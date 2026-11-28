import {
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  signOut,
} from "firebase/auth";
import { auth } from "./firebaseClient.js";
import { EventModuleError, ERROR_CODES } from "../lib/errors.js";

/**
 * Participant + admin sign-in (Google). Identity gives us:
 *  - a stable uid used in the deterministic registration id (duplicate protection)
 *  - a verified email used to detect PES members and to authorise admins
 */
const provider = new GoogleAuthProvider();
provider.setCustomParameters({ prompt: "select_account" });

export function subscribeToAuth(callback) {
  return onAuthStateChanged(auth, callback);
}

export async function signInWithGoogle() {
  try {
    const result = await signInWithPopup(auth, provider);
    return result.user;
  } catch (err) {
    if (err?.code === "auth/popup-closed-by-user" || err?.code === "auth/cancelled-popup-request") {
      return null; // user dismissed the popup — not an error
    }
    if (err?.code === "auth/popup-blocked") {
      await signInWithRedirect(auth, provider); // page navigates away
      return null;
    }
    if (err?.code === "auth/network-request-failed") {
      throw new EventModuleError(ERROR_CODES.NETWORK, "Network problem. Check your connection and try again.");
    }
    throw new EventModuleError(ERROR_CODES.UNKNOWN, "Sign-in failed. Please try again.", { cause: err });
  }
}

export function signOutUser() {
  return signOut(auth);
}

export function getCurrentUser() {
  return auth.currentUser;
}
