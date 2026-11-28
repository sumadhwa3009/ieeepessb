import { doc, getDoc } from "firebase/firestore";
import { COLLECTIONS, PARTICIPANT_TYPE, PROFILE_KEYS } from "../constants.js";
import { db } from "./firebaseClient.js";

/**
 * "Member Profile" abstraction.
 *
 * A *provider* answers one question: "is this signed-in user a PES member, and
 * if so what do we already know about them?". The event module depends only on
 * this contract, so the existing PES member system can be wired in later by
 * swapping the provider (see README → Integration Notes) without touching UI code.
 *
 *   provider.getMemberProfile(user) -> Promise<Partial<Profile> | null>
 *
 * Profile keys: name, email, phone, usn, branch, year, college.
 */

function cleanProfile(raw) {
  if (!raw || typeof raw !== "object") return {};
  const out = {};
  for (const key of PROFILE_KEYS) {
    const v = raw[key];
    if (typeof v === "string" && v.trim()) out[key] = v.trim();
  }
  return out;
}

/**
 * Default provider: a read-only directory collection `pesMemberDirectory`,
 * keyed by lower-cased email. A signed-in user may read ONLY the document whose
 * id equals their own verified email, so the directory can't be enumerated.
 */
export const directoryProvider = {
  async getMemberProfile(user) {
    const email = user?.email?.toLowerCase();
    if (!email || email.includes("/")) return null;
    try {
      const snap = await getDoc(doc(db, COLLECTIONS.MEMBER_DIRECTORY, email));
      return snap.exists() ? cleanProfile(snap.data()) : null;
    } catch (err) {
      if (err?.code === "permission-denied") return null;
      throw err;
    }
  },
};

let activeProvider = directoryProvider;

/** Swap in a different member source (e.g. adapter over the existing members26 data). */
export function setMemberProfileProvider(provider) {
  if (!provider || typeof provider.getMemberProfile !== "function") {
    throw new Error("A member profile provider must implement getMemberProfile(user).");
  }
  activeProvider = provider;
}

/** Profile an external participant saved during an earlier registration. */
export async function getSavedParticipantProfile(uid) {
  try {
    const snap = await getDoc(doc(db, COLLECTIONS.PARTICIPANT_PROFILES, uid));
    return snap.exists() ? cleanProfile(snap.data()) : {};
  } catch (err) {
    if (err?.code === "permission-denied") return {};
    throw err;
  }
}

/**
 * Work out who this participant is.
 * @returns {{ participantType, profile, lockedKeys }}
 *   lockedKeys — profile keys that come from a trusted source and must not be edited
 */
export async function resolveParticipant(user) {
  const [member, saved] = await Promise.all([
    activeProvider.getMemberProfile(user),
    getSavedParticipantProfile(user.uid),
  ]);

  const email = (user.email || "").toLowerCase();
  const isMember = !!member;
  const memberProfile = cleanProfile(member);

  const profile = {
    ...(user.displayName ? { name: user.displayName } : {}),
    ...saved,
    ...memberProfile,
    email,
  };

  const lockedKeys = new Set(["email"]);
  if (isMember) Object.keys(memberProfile).forEach((k) => lockedKeys.add(k));

  return {
    participantType: isMember ? PARTICIPANT_TYPE.PES_MEMBER : PARTICIPANT_TYPE.EXTERNAL,
    profile,
    lockedKeys,
  };
}
