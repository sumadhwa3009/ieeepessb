import {
  collection,
  getDocs,
  query,
  where,
  doc,
  setDoc,
  getDoc,
  updateDoc,
} from "firebase/firestore";

import { db } from "../../firebase";

const getPreviousWeekId = (weekId) => {

  const [year, week] =
    weekId.split("-W");

  const previousWeek =
    parseInt(week) - 1;

  return `${year}-W${String(previousWeek)
    .padStart(2, "0")}`;
};
export const getResult =
  async (weekId, usn) => {

    const resultRef = doc(
      db,
      "results",
      `${weekId}_${usn}`
    );

    const snap =
      await getDoc(resultRef);

    if (!snap.exists()) {
      return null;
    }

    return snap.data();
  };


export const getOrCreateResult = async (
  weekId,
  usn
) => {
  const resultId = `${weekId}_${usn.trim().toUpperCase()}`;

  const resultRef = doc(db, "results", resultId);

  const existingResult = await getDoc(resultRef);

  // ✅ IF RESULT ALREADY EXISTS → RETURN IT
  if (existingResult.exists()) {
    return existingResult.data();
  }

  // OTHERWISE CALCULATE

  const quizRef = doc(
    db,
    "weekly_quizzes",
    weekId
  );

  const attemptRef = doc(
    db,
    "attempts",
    resultId
  );

  const userRef = doc(
    db,
    "users",
    usn
      .trim()
      .toUpperCase()
  );

  const quizSnapshot = await getDoc(quizRef);
  const attemptSnapshot = await getDoc(attemptRef);
  const userSnapshot = await getDoc(userRef);

  if (
    !quizSnapshot.exists() ||
    !attemptSnapshot.exists()
  ) {
    return null;
  }

  const quizData = quizSnapshot.data();

  // 🔒 BLOCK IF NOT RELEASED
  if (!quizData.isResultPublished) {
    throw new Error(
      "Results are not published yet."
    );
  }

  const attemptData = attemptSnapshot.data();
  const userData = userSnapshot.data();

  // ✅ PREVIOUS WEEK CHECK
  const previousWeekId =
    getPreviousWeekId(weekId);

  const previousResultRef = doc(
    db,
    "results",
    `${previousWeekId}_${usn.trim().toUpperCase()}`
  );

  const previousResultSnapshot =
    await getDoc(previousResultRef);


  // ✅ STREAK LOGIC
  let streak = 1;

  if (previousResultSnapshot.exists()) {

    const previousData =
      previousResultSnapshot.data();

    streak =
      (
        previousData.streakAtThatTime
        ||
        previousData.streak
        ||
        0
      ) + 1;
  }


  // ✅ SCORE CALCULATION
  let correctCount = 0;
  let wrongCount = 0;

  let questionScore = 0;

  const detailedResults =
    quizData.questions.map((question) => {

      const selectedAnswer =
        attemptData.answers[question.id];

      const isCorrect =
        selectedAnswer ===
        question.correctAnswer;

      if (isCorrect) {

        correctCount++;

        questionScore += 100;

      } else {

        wrongCount++;

        questionScore += 30;
      }

      return {
        question: question.question,

        selectedAnswer,

        correctAnswer:
          question.correctAnswer,

        explanation:
          question.explanation,

        isCorrect,
      };
    });


  // ✅ STREAK BONUS
  const streakBonus =
    streak * 10;


  // ✅ FINAL WEEKLY SCORE
  const weeklyScore =
    questionScore + streakBonus;


  const updatedTotalScore =
    (userData.totalScore || 0)
    + weeklyScore;

  // ✅ UPDATE USER ONLY ONCE
  await updateDoc(userRef, {
    totalScore: updatedTotalScore,
    streak,
  });

  const finalResult = {
    weekId,
    usn,
    weeklyScore,
    correctAnswers: correctCount,
    wrongAnswers: wrongCount,
    streakAtThatTime: streak,
    streakBonus,
    totalScoreAfterQuiz:
      updatedTotalScore,
    detailedResults,
    createdAt: new Date(),
  };

  // ✅ STORE RESULT
  await setDoc(resultRef, finalResult);

  return finalResult;
};

export const publishQuizResults =
  async (weekId) => {

    // GET QUIZ
    const quizRef = doc(
      db,
      "weekly_quizzes",
      weekId
    );

    const quizSnap =
      await getDoc(quizRef);

    if (!quizSnap.exists()) {

      throw new Error(
        `Quiz ${weekId} not found`
      );
    }

    // MARK QUIZ AS PUBLISHED
    await updateDoc(
      quizRef,
      {
        isResultPublished: true,
      }
    );

    // GET ALL ATTEMPTS
    const attemptsQuery = query(
      collection(db, "attempts"),
      where("weekId", "==", weekId)
    );

    const attemptsSnap =
      await getDocs(attemptsQuery);

    // GENERATE RESULTS
    for (const attemptDoc of attemptsSnap.docs) {

      const attempt =
        attemptDoc.data();

      try {

        await getOrCreateResult(
          weekId,
          attempt.usn
        );

      } catch (error) {

        console.error(
          `Failed for ${attempt.usn}`,
          error
        );

        alert(
          `Result generation failed for ${attempt.usn}: ${error.message}`
        );

        throw error;
      }
    }

    return true;
  };