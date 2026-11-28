import { ELIGIBILITY, EVENT_STATUS, PARTICIPANT_TYPE, REGISTRATION_SOURCE } from "../constants.js";
import { toDate } from "./dates.js";

const S = EVENT_STATUS;

/** Legacy managed events predate this setting and therefore remain internal. */
export function registrationConfig(event) {
  return {
    enabled: event?.registration?.enabled ?? true,
    source: event?.registration?.source || REGISTRATION_SOURCE.INTERNAL,
    externalUrl: event?.registration?.externalUrl || "",
  };
}

export function usesInternalRegistration(event) {
  const registration = registrationConfig(event);
  return registration.enabled && registration.source === REGISTRATION_SOURCE.INTERNAL;
}

/**
 * Allowed admin transitions. Anything not listed is an invalid state change.
 * These are mirrored in firestore.rules (`validTransition`).
 *
 *   DRAFT ──► PUBLISHED ──► REGISTRATION_OPEN ──► REGISTRATION_CLOSED ──► COMPLETED
 *     ▲           │  ▲              │  ▲                  │
 *     └───────────┴──┴──(unpublish)─┘  └───(re-open)──────┘
 */
export const TRANSITIONS = Object.freeze({
  [S.DRAFT]: [S.PUBLISHED],
  [S.PUBLISHED]: [S.REGISTRATION_OPEN, S.DRAFT, S.COMPLETED],
  [S.REGISTRATION_OPEN]: [S.REGISTRATION_CLOSED, S.DRAFT, S.COMPLETED],
  [S.REGISTRATION_CLOSED]: [S.REGISTRATION_OPEN, S.DRAFT, S.COMPLETED],
  [S.COMPLETED]: [],
});

export const TRANSITION_ACTIONS = Object.freeze({
  [`${S.DRAFT}>${S.PUBLISHED}`]: { label: "Publish event", busy: "Publishing event…", variant: "primary" },
  [`${S.PUBLISHED}>${S.REGISTRATION_OPEN}`]: { label: "Open registration", busy: "Opening registration…", variant: "primary" },
  [`${S.REGISTRATION_CLOSED}>${S.REGISTRATION_OPEN}`]: { label: "Re-open registration", busy: "Re-opening registration…", variant: "primary" },
  [`${S.REGISTRATION_OPEN}>${S.REGISTRATION_CLOSED}`]: { label: "Close registration", busy: "Closing registration…", variant: "outline" },
  [`${S.PUBLISHED}>${S.DRAFT}`]: { label: "Unpublish", busy: "Unpublishing…", variant: "outline" },
  [`${S.REGISTRATION_OPEN}>${S.DRAFT}`]: { label: "Unpublish", busy: "Unpublishing…", variant: "danger" },
  [`${S.REGISTRATION_CLOSED}>${S.DRAFT}`]: { label: "Unpublish", busy: "Unpublishing…", variant: "danger" },
  [`${S.PUBLISHED}>${S.COMPLETED}`]: { label: "Mark completed", busy: "Marking completed…", variant: "outline" },
  [`${S.REGISTRATION_OPEN}>${S.COMPLETED}`]: { label: "Mark completed", busy: "Marking completed…", variant: "outline" },
  [`${S.REGISTRATION_CLOSED}>${S.COMPLETED}`]: { label: "Mark completed", busy: "Marking completed…", variant: "outline" },
});

export function canTransition(from, to) {
  return (TRANSITIONS[from] || []).includes(to);
}

/**
 * Validate a transition for a concrete event.
 * Returns an error message, or null when allowed.
 */
export function validateTransition(event, to, now = new Date()) {
  const from = event.status;
  if (!canTransition(from, to)) {
    return `An event cannot move from ${from} to ${to}.`;
  }
  if (to === S.REGISTRATION_OPEN) {
    if (!registrationConfig(event).enabled) return "Enable registration before opening it.";
    const deadline = toDate(event.registrationDeadline);
    if (!deadline) return "Set a registration deadline before opening registration.";
    if (deadline <= now) return "The registration deadline has already passed. Extend it before opening registration.";
  }
  return null;
}

export function getAvailableTransitions(event, now = new Date()) {
  return (TRANSITIONS[event.status] || []).map((to) => ({
    to,
    ...(TRANSITION_ACTIONS[`${event.status}>${to}`] || { label: to, busy: "Saving…", variant: "outline" }),
    blockedReason: validateTransition(event, to, now),
  }));
}

/** Whether `isPublic` (readable by anonymous visitors) should be true. */
export const isPublicStatus = (status) => status !== S.DRAFT;

/* ------------------------- Participant-facing state ------------------------ */

export const REG_STATE = Object.freeze({
  OPEN: "OPEN",
  NOT_YET_OPEN: "NOT_YET_OPEN",
  CLOSED: "CLOSED",
  DEADLINE_PASSED: "DEADLINE_PASSED",
  COMPLETED: "COMPLETED",
  ALREADY_REGISTERED: "ALREADY_REGISTERED",
  NOT_ELIGIBLE: "NOT_ELIGIBLE",
  UNAVAILABLE: "UNAVAILABLE",
});

const STATE_META = {
  [REG_STATE.OPEN]: { label: "Registration Open", tone: "success", canRegister: true, message: "Registrations are open for this event." },
  [REG_STATE.NOT_YET_OPEN]: { label: "Registration Not Yet Open", tone: "info", canRegister: false, message: "Registration has not opened yet. Please check back soon." },
  [REG_STATE.CLOSED]: { label: "Registration Closed", tone: "warning", canRegister: false, message: "Registration for this event is closed." },
  [REG_STATE.DEADLINE_PASSED]: { label: "Registration Closed", tone: "warning", canRegister: false, message: "The registration deadline for this event has passed." },
  [REG_STATE.COMPLETED]: { label: "Event Completed", tone: "neutral", canRegister: false, message: "This event has been completed." },
  [REG_STATE.ALREADY_REGISTERED]: { label: "Already Registered", tone: "success", canRegister: false, message: "You are already registered for this event." },
  [REG_STATE.NOT_ELIGIBLE]: { label: "PES Members Only", tone: "warning", canRegister: false, message: "This event is open to PES members only. Sign in with the email you used for your PES membership." },
  [REG_STATE.UNAVAILABLE]: { label: "Unavailable", tone: "neutral", canRegister: false, message: "This event is not available." },
};

/**
 * Compute what a participant can currently do.
 *
 * @param event          event (dates as Date/Timestamp)
 * @param opts.now       current time (injectable for tests)
 * @param opts.registration  the participant's existing registration, if any
 * @param opts.participantType  PARTICIPANT_TYPE once the participant is known
 */
export function getRegistrationState(event, { now = new Date(), registration = null, participantType = null } = {}) {
  const make = (code, extra = {}) => ({ code, ...STATE_META[code], ...extra });

  if (!event || event.status === S.DRAFT) return make(REG_STATE.UNAVAILABLE);
  if (!registrationConfig(event).enabled) return make(REG_STATE.UNAVAILABLE, { label: "Registration unavailable", message: "Registration is not available for this event." });
  if (registration && registration.status !== "CANCELLED") return make(REG_STATE.ALREADY_REGISTERED);
  if (event.status === S.COMPLETED) return make(REG_STATE.COMPLETED);
  if (event.status === S.PUBLISHED) return make(REG_STATE.NOT_YET_OPEN);
  if (event.status === S.REGISTRATION_CLOSED) return make(REG_STATE.CLOSED);

  if (event.status === S.REGISTRATION_OPEN) {
    const opensAt = toDate(event.registrationOpensAt);
    const deadline = toDate(event.registrationDeadline);
    if (opensAt && now < opensAt) return make(REG_STATE.NOT_YET_OPEN, { opensAt });
    if (!deadline || now >= deadline) return make(REG_STATE.DEADLINE_PASSED);
    if (
      event.eligibility === ELIGIBILITY.PES_MEMBERS_ONLY &&
      participantType &&
      participantType !== PARTICIPANT_TYPE.PES_MEMBER
    ) {
      return make(REG_STATE.NOT_ELIGIBLE);
    }
    return make(REG_STATE.OPEN, { deadline });
  }
  return make(REG_STATE.UNAVAILABLE);
}

/** Cheap check used on the public listing (no participant info needed). */
export function isRegistrationCurrentlyOpen(event, now = new Date()) {
  return getRegistrationState(event, { now }).code === REG_STATE.OPEN;
}
