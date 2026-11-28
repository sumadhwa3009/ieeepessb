/**
 * Central constants for the Event Registration module.
 *
 * NOTE: Collection names here are mirrored in `firestore.rules`.
 * Change both together (or neither).
 */

export const COLLECTIONS = Object.freeze({
  EVENTS: "events",
  REGISTRATIONS: "eventRegistrations",
  PARTICIPANT_PROFILES: "participantProfiles",
  MEMBER_DIRECTORY: "pesMemberDirectory",
  // Existing PES collection that already holds the admin allow-list
  // (used by Power Pulse). The module only READS it.
  ADMIN_CONFIG: "admin_config",
});

export const ADMIN_CONFIG_DOC_ID = "admins";

export const SCHEMA_VERSION = 1;

/* ----------------------------- Event lifecycle ---------------------------- */

export const EVENT_STATUS = Object.freeze({
  DRAFT: "DRAFT",
  PUBLISHED: "PUBLISHED",
  REGISTRATION_OPEN: "REGISTRATION_OPEN",
  REGISTRATION_CLOSED: "REGISTRATION_CLOSED",
  COMPLETED: "COMPLETED",
});

export const EVENT_STATUS_LIST = Object.values(EVENT_STATUS);

export const EVENT_STATUS_LABELS = Object.freeze({
  DRAFT: "Draft",
  PUBLISHED: "Published",
  REGISTRATION_OPEN: "Registration Open",
  REGISTRATION_CLOSED: "Registration Closed",
  COMPLETED: "Completed",
});

/* ------------------------------- Eligibility ------------------------------ */

export const ELIGIBILITY = Object.freeze({
  PES_MEMBERS_ONLY: "PES_MEMBERS_ONLY",
  OPEN: "OPEN", // PES members + external participants
});

export const ELIGIBILITY_LABELS = Object.freeze({
  PES_MEMBERS_ONLY: "PES Members Only",
  OPEN: "Open to Everyone (PES members + external participants)",
});

export const PARTICIPANT_TYPE = Object.freeze({
  PES_MEMBER: "PES_MEMBER",
  EXTERNAL: "EXTERNAL",
});

export const PARTICIPANT_TYPE_LABELS = Object.freeze({
  PES_MEMBER: "PES Member",
  EXTERNAL: "External Participant",
});

/** Registration is individual unless an event explicitly opts into teams. */
export const PARTICIPATION_MODE = Object.freeze({
  INDIVIDUAL: "INDIVIDUAL",
  TEAM: "TEAM",
});

export const PARTICIPATION_MODE_LABELS = Object.freeze({
  [PARTICIPATION_MODE.INDIVIDUAL]: "Individual",
  [PARTICIPATION_MODE.TEAM]: "Team",
});

export const REGISTRATION_SOURCE = Object.freeze({
  INTERNAL: "INTERNAL",
  EXTERNAL: "EXTERNAL",
});

/* ----------------------------- Registration ------------------------------ */

export const REGISTRATION_STATUS = Object.freeze({
  REGISTERED: "REGISTERED",
  // Reserved for future use (cancellation / waitlist are NOT implemented).
  CANCELLED: "CANCELLED",
  WAITLISTED: "WAITLISTED",
});

/* ------------------------------- Attendance ------------------------------ */

// Attendance is deliberately independent from registration status: a valid
// registration remains REGISTERED whether or not its holder has checked in.
export const ATTENDANCE_STATUS = Object.freeze({
  NOT_CHECKED_IN: "NOT_CHECKED_IN",
  PRESENT: "PRESENT",
});

/* --------------------------- Profile (member) fields ----------------------- */

/**
 * Fields that come from the participant's profile rather than being custom
 * event questions. `type` / `validation` here are authoritative: the form
 * builder lets admins change label, placeholder, description and required,
 * but not the underlying type.
 */
export const PROFILE_FIELDS = Object.freeze([
  { key: "name", label: "Full Name", type: "text", validation: { minLength: 2, maxLength: 100 } },
  { key: "email", label: "Email", type: "email", validation: { maxLength: 254 } },
  { key: "phone", label: "Phone Number", type: "phone", validation: {} },
  {
    key: "usn",
    label: "USN",
    type: "text",
    validation: {
      minLength: 5,
      maxLength: 20,
      pattern: "^[A-Za-z0-9]+$",
      patternMessage: "USN may contain only letters and digits.",
    },
  },
  { key: "branch", label: "Branch", type: "text", validation: { maxLength: 60 } },
  {
    key: "year",
    label: "Year",
    type: "select",
    options: ["I", "II", "III", "IV"],
    validation: {},
  },
  { key: "college", label: "College / Institution", type: "text", validation: { maxLength: 120 } },
]);

export const PROFILE_KEYS = PROFILE_FIELDS.map((f) => f.key);

/** Profile fields every event always collects (cannot be removed). */
export const MANDATORY_PROFILE_KEYS = Object.freeze(["name", "email"]);

/* ------------------------------ Limits / misc ------------------------------ */

export const LIMITS = Object.freeze({
  MAX_FIELDS: 30,
  MAX_OPTIONS: 30,
  MAX_OPTION_LENGTH: 100,
  MAX_LABEL_LENGTH: 100,
  TEXT_HARD_MAX: 500,
  TEXTAREA_HARD_MAX: 5000,
  PATTERN_MAX_LENGTH: 200,
  IMAGE_MAX_BYTES: 5 * 1024 * 1024,
  TEAM_MAX_MEMBERS: 20,
  TITLE_MAX: 120,
  SHORT_DESC_MAX: 300,
  DESC_MAX: 5000,
  INSTRUCTIONS_MAX: 2000,
  VENUE_MAX: 200,
  ADMIN_PAGE_SIZE: 25,
  EXPORT_MAX_ROWS: 5000,
});

/** Slugs that would collide with static module routes. */
export const RESERVED_SLUGS = Object.freeze([
  "registrations",
  "register",
  "registration-success",
  "new",
  "admin",
]);
