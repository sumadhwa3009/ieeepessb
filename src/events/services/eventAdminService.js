import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  updateDoc,
} from "firebase/firestore";
import { ADMIN_CONFIG_DOC_ID, COLLECTIONS, EVENT_STATUS, SCHEMA_VERSION } from "../constants.js";
import { db } from "./firebaseClient.js";
import { eventFromSnapshot, toTimestamp } from "./eventService.js";
import { countRegistrations } from "./eventRegistrationService.js";
import { ERROR_CODES, EventModuleError, normalizeError } from "../lib/errors.js";
import { normalizeFieldOrder, validateEventInput } from "../lib/validation.js";
import { isPublicStatus, validateTransition } from "../lib/lifecycle.js";

/* --------------------------- Admin authorisation --------------------------- */

/**
 * Reads the EXISTING allow-list document `admin_config/admins`
 * ({ adminEnabled, authorizedEmails[] }) — the same one Power Pulse uses.
 * This module only reads it, never writes it.
 *
 * This is a UI convenience. Real enforcement is in firestore.rules
 * (`isAdmin()`), which evaluates the same document server-side.
 */
export async function isEventAdmin(user) {
  if (!user?.email) return false;
  try {
    const snap = await getDoc(doc(db, COLLECTIONS.ADMIN_CONFIG, ADMIN_CONFIG_DOC_ID));
    if (!snap.exists()) return false;
    const data = snap.data();
    if (data.adminEnabled === false) return false;
    return Array.isArray(data.authorizedEmails) && data.authorizedEmails.includes(user.email);
  } catch (err) {
    // Non-admins are denied by rules; that simply means "not an admin".
    if (err?.code === "permission-denied") return false;
    throw normalizeError(err);
  }
}

/* --------------------------------- Reads ---------------------------------- */

export async function listAllEvents(max = 200) {
  try {
    const q = query(collection(db, COLLECTIONS.EVENTS), orderBy("createdAt", "desc"), limit(max));
    const snap = await getDocs(q);
    return snap.docs.map(eventFromSnapshot);
  } catch (err) {
    throw normalizeError(err);
  }
}

export async function getEventForAdmin(eventId) {
  try {
    const snap = await getDoc(doc(db, COLLECTIONS.EVENTS, eventId));
    return snap.exists() ? eventFromSnapshot(snap) : null;
  } catch (err) {
    throw normalizeError(err);
  }
}

/* --------------------------------- Writes --------------------------------- */

/** Fields an admin may edit (status/isPublic change only through transitions). */
function editableData(input) {
  return {
    title: input.title.trim(),
    shortDescription: (input.shortDescription || "").trim(),
    description: (input.description || "").trim(),
    instructions: (input.instructions || "").trim(),
    venue: input.venue.trim(),
    bannerUrl: (input.bannerUrl || "").trim(),
    startDate: toTimestamp(input.startDate),
    endDate: toTimestamp(input.endDate),
    registrationOpensAt: toTimestamp(input.registrationOpensAt),
    registrationDeadline: toTimestamp(input.registrationDeadline),
    eligibility: input.eligibility,
    registration: input.registration,
    participationMode: input.participationMode,
    maxTeamMembers: input.maxTeamMembers,
    payment: input.payment,
    registrationFields: normalizeFieldOrder(input.registrationFields),
  };
}

function assertValid(input, opts) {
  const errors = validateEventInput(input, opts);
  if (Object.keys(errors).length) {
    throw new EventModuleError(ERROR_CODES.VALIDATION, "Please fix the highlighted fields.", { errors });
  }
}

/** Create a DRAFT event. The slug is the document id, so uniqueness is enforced by the database. */
export async function createEvent(input, user) {
  assertValid(input, { isNew: true });
  const ref = doc(db, COLLECTIONS.EVENTS, input.slug);
  try {
    await runTransaction(db, async (tx) => {
      const existing = await tx.get(ref);
      if (existing.exists()) {
        throw new EventModuleError(ERROR_CODES.SLUG_TAKEN, "An event with this URL slug already exists.", {
          errors: { slug: "This URL slug is already in use." },
        });
      }
      tx.set(ref, {
        ...editableData(input),
        slug: input.slug,
        status: EVENT_STATUS.DRAFT,
        isPublic: false,
        schemaVersion: SCHEMA_VERSION,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        createdBy: { uid: user.uid, email: user.email },
      });
    });
    return input.slug;
  } catch (err) {
    throw normalizeError(err);
  }
}

export async function updateEvent(eventId, input) {
  assertValid({ ...input, slug: eventId }, { isNew: false });
  try {
    await updateDoc(doc(db, COLLECTIONS.EVENTS, eventId), {
      ...editableData(input),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    throw normalizeError(err);
  }
}

/**
 * Move an event through its lifecycle. Reads the current state inside a
 * transaction so two admins can't apply conflicting transitions.
 */
export async function transitionEvent(eventId, toStatus, now = new Date()) {
  const ref = doc(db, COLLECTIONS.EVENTS, eventId);
  try {
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(ref);
      if (!snap.exists()) throw new EventModuleError(ERROR_CODES.NOT_FOUND, "This event no longer exists.");
      const current = eventFromSnapshot(snap);
      const problem = validateTransition(current, toStatus, now);
      if (problem) throw new EventModuleError(ERROR_CODES.INVALID_TRANSITION, problem);
      if (toStatus === EVENT_STATUS.PUBLISHED) {
        const errors = validateEventInput(current);
        if (Object.keys(errors).length) {
          throw new EventModuleError(
            ERROR_CODES.VALIDATION,
            "Complete the event details (dates, venue, deadline) before publishing.",
            { errors }
          );
        }
      }
      tx.update(ref, {
        status: toStatus,
        isPublic: isPublicStatus(toStatus),
        updatedAt: serverTimestamp(),
      });
    });
  } catch (err) {
    throw normalizeError(err);
  }
}

/** Only DRAFT events with zero registrations can be deleted. */
export async function deleteDraftEvent(eventId) {
  try {
    const event = await getEventForAdmin(eventId);
    if (!event) return;
    if (event.status !== EVENT_STATUS.DRAFT) {
      throw new EventModuleError(ERROR_CODES.INVALID_TRANSITION, "Unpublish the event before deleting it.");
    }
    const count = await countRegistrations(eventId);
    if (count > 0) {
      throw new EventModuleError(
        ERROR_CODES.HAS_REGISTRATIONS,
        "This event has registrations and cannot be deleted."
      );
    }
    await deleteDoc(doc(db, COLLECTIONS.EVENTS, eventId));
  } catch (err) {
    throw normalizeError(err);
  }
}
