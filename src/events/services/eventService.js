import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  where,
  Timestamp,
} from "firebase/firestore";
import { COLLECTIONS } from "../constants.js";
import { db } from "./firebaseClient.js";
import { toDate } from "../lib/dates.js";
import { sortFields } from "../lib/fields.js";
import { normalizeError } from "../lib/errors.js";

/* ------------------------------ Serialisation ----------------------------- */

const DATE_KEYS = [
  "startDate",
  "endDate",
  "registrationOpensAt",
  "registrationDeadline",
  "createdAt",
  "updatedAt",
];

/** Firestore snapshot -> plain event object with Date fields. */
export function eventFromSnapshot(snap) {
  const data = snap.data();
  const event = { id: snap.id, ...data };
  for (const key of DATE_KEYS) event[key] = toDate(data[key]);
  event.registrationFields = sortFields(data.registrationFields || []);
  return event;
}

export function toTimestamp(value) {
  const d = toDate(value);
  return d ? Timestamp.fromDate(d) : null;
}

/* --------------------------------- Reads --------------------------------- */

/**
 * Events visible to the public (everything except DRAFT).
 * Sorted client-side to avoid a composite index; the list is small.
 */
export async function listPublicEvents(max = 100) {
  try {
    const q = query(
      collection(db, COLLECTIONS.EVENTS),
      where("isPublic", "==", true),
      limit(max),
    );
    const snap = await getDocs(q);
    return snap.docs
      .map(eventFromSnapshot)
      .sort(
        (a, b) => (b.startDate?.getTime() ?? 0) - (a.startDate?.getTime() ?? 0),
      );
  } catch (err) {
    console.error("[Event Registration] Failed to load public events", {
      code: err?.code,
      message: err?.message,
      name: err?.name,
      error: err,
    });

    const normalized = normalizeError(err);

    console.error("[Event Registration] Normalized error", {
      code: normalized?.code,
      message: normalized?.message,
      cause: normalized?.cause,
      error: normalized,
    });

    throw normalized;
  }
}

/**
 * Load one event by slug (which is also its document id).
 * Returns null when it doesn't exist OR isn't visible (drafts are indistinguishable
 * from missing events for non-admins — rules deny the read).
 */
export async function getEventBySlug(slug) {
  try {
    const snap = await getDoc(doc(db, COLLECTIONS.EVENTS, slug));
    return snap.exists() ? eventFromSnapshot(snap) : null;
  } catch (err) {
    if (err?.code === "permission-denied") return null;
    throw normalizeError(err);
  }
}
