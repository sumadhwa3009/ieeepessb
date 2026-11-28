/**
 * Typed errors so the UI can show friendly messages without parsing strings.
 */
export const ERROR_CODES = Object.freeze({
  NOT_FOUND: "NOT_FOUND",
  PERMISSION_DENIED: "PERMISSION_DENIED",
  UNAUTHENTICATED: "UNAUTHENTICATED",
  NETWORK: "NETWORK",
  VALIDATION: "VALIDATION",
  SLUG_TAKEN: "SLUG_TAKEN",
  INVALID_TRANSITION: "INVALID_TRANSITION",
  ALREADY_REGISTERED: "ALREADY_REGISTERED",
  REGISTRATION_CLOSED: "REGISTRATION_CLOSED",
  DEADLINE_PASSED: "DEADLINE_PASSED",
  NOT_ELIGIBLE: "NOT_ELIGIBLE",
  HAS_REGISTRATIONS: "HAS_REGISTRATIONS",
  MISSING_INDEX: "MISSING_INDEX",
  UNKNOWN: "UNKNOWN",
});

export class EventModuleError extends Error {
  constructor(code, message, details = {}) {
    super(message);
    this.name = "EventModuleError";
    this.code = code;
    this.details = details;
  }
}

const FRIENDLY = {
  [ERROR_CODES.NOT_FOUND]: "We couldn't find that event.",
  [ERROR_CODES.PERMISSION_DENIED]: "You don't have permission to do that.",
  [ERROR_CODES.UNAUTHENTICATED]: "Please sign in to continue.",
  [ERROR_CODES.NETWORK]: "Network problem. Check your connection and try again.",
  [ERROR_CODES.MISSING_INDEX]: "This view needs a database index that hasn't been created yet. Deploy firestore.indexes.json.",
  [ERROR_CODES.UNKNOWN]: "Something went wrong. Please try again.",
};

/** Convert any thrown value into an EventModuleError. */
export function normalizeError(err) {
  if (err instanceof EventModuleError) return err;
  const code = err?.code || "";
  if (code === "permission-denied" || code === "functions/permission-denied") {
    return new EventModuleError(ERROR_CODES.PERMISSION_DENIED, FRIENDLY.PERMISSION_DENIED);
  }
  if (code === "unauthenticated" || code === "functions/unauthenticated") {
    return new EventModuleError(ERROR_CODES.UNAUTHENTICATED, FRIENDLY.UNAUTHENTICATED);
  }
  if (code === "unavailable" || code === "deadline-exceeded" || code === "functions/unavailable" || code === "auth/network-request-failed") {
    return new EventModuleError(ERROR_CODES.NETWORK, FRIENDLY.NETWORK);
  }
  if (code === "failed-precondition" && /index/i.test(err?.message || "")) {
    return new EventModuleError(ERROR_CODES.MISSING_INDEX, FRIENDLY.MISSING_INDEX);
  }
  return new EventModuleError(ERROR_CODES.UNKNOWN, FRIENDLY.UNKNOWN, { cause: err });
}

export const friendlyMessage = (err) => normalizeError(err).message;
