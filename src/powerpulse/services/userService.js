import {
  doc,
  getDoc,
  setDoc,
} from "firebase/firestore";

import { db } from "../../firebase";

export const findUserByUSN = async (usn) => {
  const userRef = doc(
    db,
    "users",
    usn.trim().toUpperCase()
  )

  const snapshot = await getDoc(userRef);

  if (snapshot.exists()) {
    return snapshot.data();
  }

  return null;
};

// ✅ GET USER BY USN
export const getUserByUSN =
  async (usn) => {

    const ref = doc(
      db,
      "users",
      usn
    );

    const snapshot =
      await getDoc(ref);

    if (!snapshot.exists()) {
      return null;
    }

    return snapshot.data();
  };

export const createUser = async (userData) => {
  const userRef = doc(db, "users", userData.usn);

  await setDoc(userRef, {
    ...userData,

    totalScore: 0,

    streak: 0,

    createdAt: new Date(),
  });

  return userData;
};