import {
  doc,
  getDoc,
  setDoc,
} from "firebase/firestore";

import { db } from "../../firebase";

export const submitQuizAttempt = async (
  weekId,
  usn,
  answers
) => {
  const attemptId = `${weekId}_${usn.trim().toUpperCase()}`;

  const attemptRef = doc(
    db,
    "attempts",
    attemptId
  );

  const existingAttempt = await getDoc(attemptRef);

  if (existingAttempt.exists()) {
    throw new Error(
      "You have already attempted this week's quiz."
    );
  }

  const quizRef = doc(
    db,
    "weekly_quizzes",
    weekId
  );

  const quizSnapshot =
    await getDoc(quizRef);

  if (!quizSnapshot.exists()) {
    throw new Error(
      "Quiz not found."
    );
  }

  const quizData =
    quizSnapshot.data();


  // 🔒 BLOCK IF RESULTS PUBLISHED
  if (quizData.isResultPublished) {

    throw new Error(
      "Quiz is closed. Results have already been published."
    );
  }

  await setDoc(attemptRef, {
    weekId,
    usn: usn.trim().toUpperCase(),
    answers,
    submittedAt: new Date(),
  });

  return true;
};