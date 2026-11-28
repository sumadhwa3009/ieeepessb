import {
  collection,
  doc,
  getCountFromServer,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  startAfter,
  where,
  writeBatch,
} from "firebase/firestore";
import {
  COLLECTIONS,
  LIMITS,
  PARTICIPANT_TYPE,
  REGISTRATION_STATUS,
  ATTENDANCE_STATUS,
  SCHEMA_VERSION,
} from "../constants.js";
import { db } from "./firebaseClient.js";
import { toDate } from "../lib/dates.js";
import { ERROR_CODES, EventModuleError, normalizeError } from "../lib/errors.js";
import { sortFields, teamMemberProfileFields } from "../lib/fields.js";
import { referenceNumber, registrationId } from "../lib/ids.js";
import { REG_STATE, getRegistrationState } from "../lib/lifecycle.js";
import { normalizeValues, validateForm } from "../lib/validation.js";
import { eventFromSnapshot } from "./eventService.js";
import { calculatePayment, isTeamEvent, normaliseTeam, validateTeam } from "../lib/participation.js";
import { usesInternalRegistration } from "../lib/lifecycle.js";

/* ------------------------------ Serialisation ----------------------------- */

export function registrationFromSnapshot(snap) {
  const d = snap.data();
  return {
    id: snap.id,
    ...d,
    registeredAt: toDate(d.registeredAt),
    updatedAt: toDate(d.updatedAt),
    checkedInAt: toDate(d.checkedInAt),
  };
}

/* ------------------------------ Participant API --------------------------- */

/** The signed-in participant's own registration for an event (or null). */
export async function getMyRegistration(eventId, uid) {
  try {
    const snap = await getDoc(doc(db, COLLECTIONS.REGISTRATIONS, registrationId(eventId, uid)));
    return snap.exists() ? registrationFromSnapshot(snap) : null;
  } catch (err) {
    if (err?.code === "permission-denied") return null;
    throw normalizeError(err);
  }
}

// One in-flight submission per registration id: repeated clicks / double
// effects in the same tab share the same promise instead of firing twice.
const inflight = new Map();

/**
 * Register the signed-in participant for an event.
 *
 * Idempotent by construction:
 *  - the document id is deterministic (`eventId_uid`) and rules allow `create`
 *    only, so a duplicate can never overwrite or double-count;
 *  - if the write is rejected (e.g. a retry after the first attempt actually
 *    succeeded, or a second tab won the race) we look the document up and, when
 *    it exists, return it with `alreadyRegistered: true` instead of failing.
 *
 * @param {object} args
 * @param {object} args.event        event from eventService
 * @param {object} args.user         Firebase auth user
 * @param {string} args.participantType  PARTICIPANT_TYPE (derived from member directory)
 * @param {object} args.values       { [fieldId]: value } for ALL form fields (profile + custom)
 * @returns {Promise<{ registration, alreadyRegistered: boolean }>}
 */
export function submitRegistration(args) {
  const key = registrationId(args.event.id, args.user.uid);
  if (inflight.has(key)) return inflight.get(key);
  const promise = doSubmit(args).finally(() => inflight.delete(key));
  inflight.set(key, promise);
  return promise;
}

async function doSubmit({ event, user, participantType, values, team = null, now = new Date() }) {
  if (!usesInternalRegistration(event)) {
    throw new EventModuleError(ERROR_CODES.REGISTRATION_CLOSED, "This event is not using the inbuilt registration form.");
  }
  const regId = registrationId(event.id, user.uid);

  // 1. State checks (UX; the real gate is Firestore rules)
  const state = getRegistrationState(event, { now, participantType });
  if (!state.canRegister) {
    const code =
      state.code === REG_STATE.DEADLINE_PASSED ? ERROR_CODES.DEADLINE_PASSED
      : state.code === REG_STATE.NOT_ELIGIBLE ? ERROR_CODES.NOT_ELIGIBLE
      : ERROR_CODES.REGISTRATION_CLOSED;
    throw new EventModuleError(code, state.message);
  }

  // 2. Validate answers
  const fields = sortFields(event.registrationFields);
  const profileFields = isTeamEvent(event)
    ? teamMemberProfileFields(fields)
    : fields.filter((field) => field.source === "profile");
  const responseFields = fields.filter((field) => field.source !== "profile");
  const { errors, isValid } = validateForm(isTeamEvent(event) ? responseFields : fields, values);
  if (!isValid) {
    throw new EventModuleError(ERROR_CODES.VALIDATION, "Please fix the highlighted fields.", { errors });
  }
  if (isTeamEvent(event)) {
    const checked = validateTeam(event, team, profileFields);
    if (!checked.isValid) throw new EventModuleError(ERROR_CODES.VALIDATION, "Please fix the highlighted team details.", { errors: checked.errors });
  }

  // 3. Split into profile snapshot vs event-specific responses
  const normalized = normalizeValues(fields, values);
  const profileSnapshot = {};
  const responses = {};
  for (const f of responseFields) {
    if (!(f.fieldId in normalized)) continue;
    responses[f.fieldId] = normalized[f.fieldId];
  }
  if (!isTeamEvent(event)) {
    for (const f of profileFields) {
      if (f.fieldId in normalized) profileSnapshot[f.profileKey] = normalized[f.fieldId];
    }
  }
  // Identity is bound to the verified account, never to form input.
  const normalisedTeam = isTeamEvent(event) ? normaliseTeam(team, profileFields, user) : null;
  if (normalisedTeam) Object.assign(profileSnapshot, normalisedTeam.members[0]?.profile || {});
  profileSnapshot.email = (user.email || "").toLowerCase();
  profileSnapshot.name = profileSnapshot.name || user.displayName || "";
  const payment = isTeamEvent(event)
    ? calculatePayment(event.payment, normalisedTeam.members)
    : calculatePayment(event.payment, [{ ieeeMember: !!team?.members?.[0]?.ieeeMember }]);

  const regRef = doc(db, COLLECTIONS.REGISTRATIONS, regId);
  const payload = {
    eventId: event.id,
    eventTitle: event.title,
    participantId: user.uid,
    participantType,
    profileSnapshot,
    responses,
    ...(normalisedTeam ? { team: normalisedTeam } : {}),
    ...(payment ? {
      payment: {
        ...payment,
        ...(normalisedTeam ? {} : {
          members: [{
            ieeeMember: !!team?.members?.[0]?.ieeeMember,
            ...(team?.members?.[0]?.ieeeMember ? { ieeeMembershipId: team.members[0].ieeeMembershipId.trim() } : {}),
          }],
        }),
      },
    } : {}),
    status: REGISTRATION_STATUS.REGISTERED,
    referenceNumber: referenceNumber(regId),
    // An opaque, high-entropy value used only by the attendance function.
    // It intentionally contains no personal or predictable registration data.
    attendanceToken: crypto.randomUUID(),
    attendanceStatus: ATTENDANCE_STATUS.NOT_CHECKED_IN,
    checkedInAt: null,
    checkedInBy: null,
    schemaVersion: SCHEMA_VERSION,
    registeredAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  // 4. Atomic write: registration (+ reusable profile for external participants)
  try {
    const batch = writeBatch(db);
    batch.set(regRef, payload);
    if (participantType === PARTICIPANT_TYPE.EXTERNAL) {
      batch.set(
        doc(db, COLLECTIONS.PARTICIPANT_PROFILES, user.uid),
        { ...profileSnapshot, updatedAt: serverTimestamp() },
        { merge: true }
      );
    }
    await batch.commit();
  } catch (err) {
    return recoverFromFailedWrite(err, event, regId, user, participantType);
  }

  // The write has succeeded. Reading it back only adds server timestamps, so a
  // failure here must not be reported to the participant as a failed registration.
  let created = null;
  try {
    created = await getMyRegistration(event.id, user.uid);
  } catch {
    /* use the local payload below */
  }
  return {
    registration: created ?? { id: regId, ...payload, registeredAt: now, updatedAt: now },
    alreadyRegistered: false,
  };
}

/**
 * A failed create usually means one of:
 *   (a) it already exists (duplicate / retry / other tab)  -> treat as success
 *   (b) registration closed, deadline passed, or not eligible (rules)
 *   (c) network / other
 */
async function recoverFromFailedWrite(err, event, regId, user, participantType) {
  if (err?.code === "permission-denied") {
    const existing = await getMyRegistration(event.id, user.uid);
    if (existing) return { registration: existing, alreadyRegistered: true };

    // Re-read the event: its state may have changed since the page loaded.
    try {
      const fresh = await getDoc(doc(db, COLLECTIONS.EVENTS, event.id));
      if (fresh.exists()) {
        const state = getRegistrationState(eventFromSnapshot(fresh), { participantType });
        if (!state.canRegister) {
          const code =
            state.code === REG_STATE.DEADLINE_PASSED ? ERROR_CODES.DEADLINE_PASSED
            : state.code === REG_STATE.NOT_ELIGIBLE ? ERROR_CODES.NOT_ELIGIBLE
            : ERROR_CODES.REGISTRATION_CLOSED;
          throw new EventModuleError(code, state.message);
        }
      }
    } catch (inner) {
      if (inner instanceof EventModuleError) throw inner;
    }
    throw new EventModuleError(
      ERROR_CODES.PERMISSION_DENIED,
      "We couldn't complete your registration. Registration may have just closed — please refresh and try again."
    );
  }

  // Network failure: the write might still have landed. Check before reporting failure.
  if (err?.code === "unavailable" || err?.code === "deadline-exceeded") {
    try {
      const existing = await getMyRegistration(event.id, user.uid);
      if (existing) return { registration: existing, alreadyRegistered: true };
    } catch {
      /* fall through to the network error */
    }
  }
  throw normalizeError(err);
}

/* ---------------------------------- Admin API ------------------------------ */

/**
 * One page of registrations for an event, newest first.
 * Pass the previous `cursor` to fetch the next page.
 */
export async function listRegistrationsPage(eventId, { pageSize = LIMITS.ADMIN_PAGE_SIZE, cursor = null } = {}) {
  try {
    const constraints = [
      where("eventId", "==", eventId),
      orderBy("registeredAt", "desc"),
      ...(cursor ? [startAfter(cursor)] : []),
      limit(pageSize),
    ];
    const snap = await getDocs(query(collection(db, COLLECTIONS.REGISTRATIONS), ...constraints));
    return {
      items: snap.docs.map(registrationFromSnapshot),
      cursor: snap.docs.length ? snap.docs[snap.docs.length - 1] : cursor,
      hasMore: snap.docs.length === pageSize,
    };
  } catch (err) {
    throw normalizeError(err);
  }
}

/** Server-side count (a single aggregation read, no document downloads). */
export async function countRegistrations(eventId, status = null) {
  try {
    const constraints = [where("eventId", "==", eventId), ...(status ? [where("status", "==", status)] : [])];
    const snap = await getCountFromServer(query(collection(db, COLLECTIONS.REGISTRATIONS), ...constraints));
    return snap.data().count;
  } catch (err) {
    throw normalizeError(err);
  }
}

/** Server-side count of an event's registrations for one participant type. */
export async function countRegistrationsByType(eventId, participantType) {
  try {
    const snap = await getCountFromServer(
      query(collection(db, COLLECTIONS.REGISTRATIONS), where("eventId", "==", eventId), where("participantType", "==", participantType))
    );
    return snap.data().count;
  } catch (err) {
    throw normalizeError(err);
  }
}

/** Server-side count of eligible registrations that have completed check-in. */
export async function countPresentRegistrations(eventId) {
  try {
    const snap = await getCountFromServer(query(
      collection(db, COLLECTIONS.REGISTRATIONS),
      where("eventId", "==", eventId),
      where("status", "==", REGISTRATION_STATUS.REGISTERED),
      where("attendanceStatus", "==", ATTENDANCE_STATUS.PRESENT),
    ));
    return snap.data().count;
  } catch (err) {
    throw normalizeError(err);
  }
}

/** Every registration for an event (used by CSV export), capped for safety. */
export async function listAllRegistrations(eventId, onProgress) {
  const all = [];
  let cursor = null;
  for (;;) {
    const page = await listRegistrationsPage(eventId, { pageSize: 200, cursor });
    all.push(...page.items);
    onProgress?.(all.length);
    cursor = page.cursor;
    if (!page.hasMore || all.length >= LIMITS.EXPORT_MAX_ROWS) break;
  }
  return all;
}
