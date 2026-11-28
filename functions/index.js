/**
 * Import function triggers from their respective submodules:
 *
 * const {onCall} = require("firebase-functions/v2/https");
 * const {onDocumentWritten} = require("firebase-functions/v2/firestore");
 *
 * See a full list of supported triggers at https://firebase.google.com/docs/functions
 */

const {setGlobalOptions} = require("firebase-functions");
const {onCall, HttpsError} = require("firebase-functions/v2/https");
const logger = require("firebase-functions/logger");
const {initializeApp} = require("firebase-admin/app");
const {FieldValue, getFirestore} = require("firebase-admin/firestore");

// For cost control, you can set the maximum number of containers that can be
// running at the same time. This helps mitigate the impact of unexpected
// traffic spikes by instead downgrading performance. This limit is a
// per-function limit. You can override the limit for each function using the
// `maxInstances` option in the function's options, e.g.
// `onRequest({ maxInstances: 5 }, (req, res) => { ... })`.
// NOTE: setGlobalOptions does not apply to functions using the v1 API. V1
// functions should each use functions.runWith({ maxInstances: 10 }) instead.
// In the v1 API, each function can only serve one request per container, so
// this will be the maximum concurrent request count.
setGlobalOptions({ maxInstances: 10 });

initializeApp();

/**
 * Check an attendee in exactly once. This is intentionally callable only: the
 * browser never writes attendance fields directly, and the Admin SDK validates
 * the same admin_config/admins allow-list used by the PES website UI.
 */
exports.checkInEventRegistration = onCall({region: "asia-south1"}, async (request) => {
  const {auth, data} = request;
  if (!auth?.uid || !auth.token.email) {
    throw new HttpsError("unauthenticated", "Sign in with an authorised administrator account.");
  }
  const eventId = typeof data?.eventId === "string" ? data.eventId : "";
  const attendanceToken = typeof data?.attendanceToken === "string" ? data.attendanceToken : "";
  const referenceNumber = typeof data?.referenceNumber === "string" ? data.referenceNumber.trim().toUpperCase() : "";
  const hasToken = !!attendanceToken;
  const hasReference = !!referenceNumber;
  if (!eventId || hasToken === hasReference) {
    throw new HttpsError("invalid-argument", "Provide exactly one attendance pass or registration reference.");
  }
  if (hasToken && !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(attendanceToken)) {
    throw new HttpsError("invalid-argument", "The attendance pass is invalid.");
  }
  if (hasReference && !/^PES-[0-9A-Z]{4}-[0-9A-Z]{4}$/.test(referenceNumber)) {
    throw new HttpsError("invalid-argument", "Enter a valid registration reference.");
  }

  const db = getFirestore();
  const adminSnap = await db.doc("admin_config/admins").get();
  const config = adminSnap.exists ? adminSnap.data() : null;
  const authorised = config?.adminEnabled !== false
    && Array.isArray(config?.authorizedEmails)
    && config.authorizedEmails.includes(auth.token.email);
  if (!authorised) throw new HttpsError("permission-denied", "Administrator access is required.");

  const lookupField = hasToken ? "attendanceToken" : "referenceNumber";
  const lookupValue = hasToken ? attendanceToken : referenceNumber;
  const candidates = await db.collection("eventRegistrations")
    .where(lookupField, "==", lookupValue)
    .limit(2)
    .get();
  if (candidates.empty || candidates.docs[0].data().eventId !== eventId) {
    throw new HttpsError("not-found", "This registration does not belong to this event.");
  }
  if (candidates.size > 1) {
    logger.error("Duplicate attendance lookup value detected", {eventId, lookupField});
    throw new HttpsError("failed-precondition", "This registration cannot be checked in. Contact an administrator.");
  }

  const registration = candidates.docs[0];
  const outcome = await db.runTransaction(async (transaction) => {
    const current = await transaction.get(registration.ref);
    if (!current.exists) throw new HttpsError("not-found", "This registration no longer exists.");
    if (current.data().eventId !== eventId) throw new HttpsError("not-found", "This registration does not belong to this event.");
    if (current.data().status !== "REGISTERED") throw new HttpsError("failed-precondition", "This registration is not eligible for check-in.");
    const summary = {
      registrationId: current.id,
      participantName: current.data().profileSnapshot?.name || "Participant",
      referenceNumber: current.data().referenceNumber,
      participantType: current.data().participantType || "",
      attendanceStatus: current.data().attendanceStatus || "NOT_CHECKED_IN",
    };
    if (current.data().attendanceStatus === "PRESENT") return {alreadyCheckedIn: true, ...summary};
    transaction.update(registration.ref, {
      attendanceStatus: "PRESENT",
      checkedInAt: FieldValue.serverTimestamp(),
      checkedInBy: {uid: auth.uid, email: auth.token.email},
      updatedAt: FieldValue.serverTimestamp(),
    });
    return {alreadyCheckedIn: false, ...summary, attendanceStatus: "PRESENT"};
  });
  return outcome;
});

// Create and deploy your first functions
// https://firebase.google.com/docs/functions/get-started

// exports.helloWorld = onRequest((request, response) => {
//   logger.info("Hello logs!", {structuredData: true});
//   response.send("Hello from Firebase!");
// });
