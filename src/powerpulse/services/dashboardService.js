import {
  collection,
  query,
  where,
  getDocs,
  doc,
  getDoc,
} from "firebase/firestore";

import { db } from "../../firebase";


// GET CURRENT ACTIVE QUIZ
export const getActiveQuiz = async () => {

  const q = query(
    collection(db, "weekly_quizzes"),
    where("isActive", "==", true)
  );

  const snapshot = await getDocs(q);

  if (snapshot.empty) {
    return null;
  }

  const quizDoc = snapshot.docs[0];

  return {
    id: quizDoc.id,
    ...quizDoc.data(),
  };
};


// CHECK ATTEMPT
export const hasUserAttemptedQuiz =
  async (weekId, usn) => {

    const attemptRef = doc(
      db,
      "attempts",
      `${weekId}_${usn}`
    );

    const snapshot =
      await getDoc(attemptRef);

    return snapshot.exists();
  };

export const getLatestQuiz =
  async () => {

    const snapshot =
      await getDocs(
        collection(db, "weekly_quizzes")
      );

    if (snapshot.empty) {
      return null;
    }

    const quizzes =
      snapshot.docs
        .map((doc) => ({
          id: doc.id,
          ...doc.data(),
        }))

        // ONLY RESULT-PUBLISHED QUIZZES
        .filter(
          (quiz) =>
            quiz.isResultPublished === true
        );

    if (quizzes.length === 0) {
      return null;
    }

    quizzes.sort((a, b) =>
      b.weekId.localeCompare(a.weekId)
    );

    return quizzes[0];
  };