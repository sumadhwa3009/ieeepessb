import { EVENT_STATUS } from "../constants.js";
import { paths } from "../config.js";
import { listPublicEvents } from "./eventService.js";

// These remain in the established upcoming-event workflow until they are
// independently managed in Firestore; the historical migration excludes them.
export const LEGACY_UPCOMING_EVENT_IDS = Object.freeze([
  "killswitch-2-0",
  "innovolt-16-hour-hackathon",
]);

function dateKey(value) {
  if (!(value instanceof Date) || Number.isNaN(value.getTime())) return "";
  return `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, "0")}-${String(value.getDate()).padStart(2, "0")}`;
}

function displayDate(start, end) {
  if (!start) return "Date to be announced";
  const opts = { month: "long", day: "numeric", year: "numeric" };
  if (!end || dateKey(start) === dateKey(end)) return start.toLocaleDateString("en-IN", opts);
  if (start.getFullYear() === end.getFullYear() && start.getMonth() === end.getMonth()) {
    return `${start.toLocaleDateString("en-IN", { month: "long", day: "numeric" })}–${end.getDate()}, ${end.getFullYear()}`;
  }
  return `${start.toLocaleDateString("en-IN", opts)}–${end.toLocaleDateString("en-IN", opts)}`;
}

/** Maps a managed Firestore event into the established Events-page card shape. */
export function toWebsiteEvent(event) {
  const legacy = event.legacy && typeof event.legacy === "object" ? event.legacy : {};
  return {
    id: event.id,
    title: event.title,
    startDate: dateKey(event.startDate),
    endDate: dateKey(event.endDate || event.startDate),
    displayDate: legacy.displayDate || displayDate(event.startDate, event.endDate),
    shortDescription: event.shortDescription,
    description: event.description,
    type: legacy.type || "",
    venue: event.venue,
    galleryQuery: legacy.galleryQuery || event.title,
    vtoolsUrl: legacy.vtoolsUrl || null,
    // Legacy external links remain intact. A managed event first opens its
    // details page, where its current registration status is explained and the
    // actual registration action is available.
    registrationUrl: legacy.registrationUrl || null,
    registrationRoute: event.status === EVENT_STATUS.REGISTRATION_OPEN ? paths.event(event.id) : null,
  };
}

export async function listWebsiteEvents() {
  return (await listPublicEvents()).map(toWebsiteEvent);
}

/**
 * Controlled migration fallback: Firestore wins for matching IDs, preventing
 * duplicates while every unmigrated legacy record remains visible. Once the
 * migration is complete, each legacy ID has a Firestore counterpart and this
 * naturally becomes a Firestore-only list without deleting the source file.
 */
export function mergeWebsiteEvents(managedEvents, legacyEvents) {
  const managedIds = new Set(managedEvents.map((event) => event.id));
  const unmatchedLegacy = legacyEvents.filter((event) => !managedIds.has(event.id));
  return [...managedEvents, ...unmatchedLegacy];
}
