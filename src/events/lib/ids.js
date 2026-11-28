import { RESERVED_SLUGS } from "../constants.js";

/**
 * Registration documents use a DETERMINISTIC id: `${eventId}_${participantId}`.
 * Because Firestore document ids are unique per collection, a second
 * registration by the same participant for the same event targets the same
 * document. Security rules only allow `create`, never `update`, so the
 * duplicate is rejected by the database itself.
 *
 * Event ids are slugs, which never contain "_" (see SLUG_PATTERN), so the
 * id can be split unambiguously.
 */
export function registrationId(eventId, participantId) {
  if (!eventId || !participantId) {
    throw new Error("registrationId requires eventId and participantId");
  }
  return `${eventId}_${participantId}`;
}

/** Human-friendly reference derived from the registration id (cyrb53 hash). */
export function referenceNumber(regId) {
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < regId.length; i++) {
    const ch = regId.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  const n = 4294967296 * (2097151 & h2) + (h1 >>> 0);
  const code = n.toString(36).toUpperCase().padStart(8, "0").slice(-8);
  return `PES-${code.slice(0, 4)}-${code.slice(4)}`;
}

/* ---------------------------------- Slugs --------------------------------- */

// lowercase alphanumerics, optionally separated by single "-" or "."
export const SLUG_PATTERN = /^[a-z0-9]+(?:[-.][a-z0-9]+)*$/;
export const SLUG_MIN = 3;
export const SLUG_MAX = 64;

export function slugify(text) {
  return String(text || "")
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9.]+/g, "-")
    .replace(/\.{2,}/g, ".")
    .replace(/-{2,}/g, "-")
    .replace(/^[-.]+|[-.]+$/g, "")
    .slice(0, SLUG_MAX)
    .replace(/[-.]+$/g, "");
}

/** Returns an error message or null. */
export function validateSlug(slug) {
  if (!slug) return "URL slug is required.";
  if (slug.length < SLUG_MIN || slug.length > SLUG_MAX) {
    return `URL slug must be ${SLUG_MIN}–${SLUG_MAX} characters.`;
  }
  if (!SLUG_PATTERN.test(slug)) {
    return "Use lowercase letters, digits, hyphens and dots only (no spaces or underscores).";
  }
  if (RESERVED_SLUGS.includes(slug)) {
    return `"${slug}" is reserved. Choose a different slug.`;
  }
  return null;
}

/* ------------------------------- Field ids -------------------------------- */

export const FIELD_ID_PATTERN = /^[a-z][a-z0-9_]{0,39}$/;

/** Build a unique, stable fieldId from a label (e.g. "Team Size" -> team_size). */
export function fieldIdFromLabel(label, takenIds = []) {
  let base = String(label || "")
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 32);
  if (!base || !/^[a-z]/.test(base)) base = `field_${base}`.replace(/_+$/g, "");
  if (base === "field") base = "field_1";
  let id = base;
  let n = 2;
  const taken = new Set(takenIds);
  while (taken.has(id)) {
    id = `${base}_${n++}`.slice(0, 40);
  }
  return id;
}
