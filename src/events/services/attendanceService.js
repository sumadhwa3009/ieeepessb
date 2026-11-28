import { getFunctions, httpsCallable } from "firebase/functions";
import { app } from "../../firebase.js";
import { ERROR_CODES, EventModuleError, normalizeError } from "../lib/errors.js";

// Reuse the PES Firebase app and its signed-in auth context. The server, not
// this client, is the authority for administrator eligibility and check-in.
const checkIn = httpsCallable(getFunctions(app, "asia-south1"), "checkInEventRegistration");

export async function checkInRegistration({ eventId, attendanceToken }) {
  try {
    console.info("[AttendanceService] Invoking check-in callable.");
    const result = await checkIn({ eventId, attendanceToken });
    console.info("[AttendanceService] Check-in callable completed.");
    return result.data;
  } catch (error) {
    console.warn("[AttendanceService] Check-in callable failed.", error?.code || error?.name || "unknown");
    throw normalizeError(error);
  }
}

/** Manual fallback uses the same callable, authorisation, and transaction as QR check-in. */
export async function checkInRegistrationByReference({ eventId, referenceNumber }) {
  try {
    console.info("[AttendanceService] Invoking reference check-in callable.");
    const result = await checkIn({ eventId, referenceNumber });
    console.info("[AttendanceService] Reference check-in callable completed.");
    return result.data;
  } catch (error) {
    console.warn("[AttendanceService] Reference check-in callable failed.", error?.code || error?.name || "unknown");
    // A correctly formatted reference is validated locally before this request.
    // The previous deployed callable accepted only attendanceToken and returns
    // invalid-argument for referenceNumber, so make that deployment mismatch
    // actionable rather than presenting a generic error to organisers.
    if (error?.code === "functions/invalid-argument") {
      throw new EventModuleError(
        ERROR_CODES.UNKNOWN,
        "Manual check-in is not available until the updated attendance function is deployed. QR check-in remains unchanged.",
        { cause: error }
      );
    }
    throw normalizeError(error);
  }
}
