import {
  doc,
  setDoc,
  updateDoc,
  collection,
  getDocs,
  deleteDoc,
} from "firebase/firestore";

import { db } from "../../firebase";

// ✅ CREATE QUIZ
export const createQuiz = async (quizData) => {
  const quizRef = doc(db, "weekly_quizzes", quizData.weekId);

  await setDoc(quizRef, {
    ...quizData,
    isActive: false,
    isResultPublished: false,
  });
};

// ✅ DEACTIVATE ALL OTHER QUIZZES
export const deactivateAllQuizzes = async () => {
  const snapshot = await getDocs(collection(db, "weekly_quizzes"));

  const promises = [];

  snapshot.forEach((docSnap) => {
    const ref = doc(db, "weekly_quizzes", docSnap.id);

    promises.push(
      updateDoc(ref, { isActive: false })
    );
  });

  await Promise.all(promises);
};

// ✅ ACTIVATE ONE QUIZ ONLY
export const activateQuiz = async (weekId) => {
  await deactivateAllQuizzes();

  const quizRef = doc(db, "weekly_quizzes", weekId);

  await updateDoc(quizRef, {
    isActive: true,
  });
};

// ✅ PUBLISH RESULTS
export const publishResults = async (weekId) => {
  const quizRef = doc(db, "weekly_quizzes", weekId);

  await updateDoc(quizRef, {
    isResultPublished: true,
  });
};

// ✅ UNPUBLISH (if mistake)
export const unpublishResults = async (weekId) => {
  const quizRef = doc(db, "weekly_quizzes", weekId);

  await updateDoc(quizRef, {
    isResultPublished: false,
  });
};

//Fetch All Quizzes
export const getAllQuizzes = async () => {
  const snapshot = await getDocs(collection(db, "weekly_quizzes"));

  const quizzes = [];

  snapshot.forEach((doc) => {
    quizzes.push(doc.data());
  });

  return quizzes;
};

// ✅ DELETE QUIZ
export const deleteQuiz =
    async (weekId) => {

        // DELETE QUIZ
        await deleteDoc(
            doc(
                db,
                "weekly_quizzes",
                weekId
            )
        );

        // DELETE RESULTS
        const resultsSnapshot =
            await getDocs(
                collection(db, "results")
            );

        for (const resultDoc of resultsSnapshot.docs) {

            const data =
                resultDoc.data();

            if (data.weekId === weekId) {

                await deleteDoc(
                    resultDoc.ref
                );
            }
        }

        // DELETE ATTEMPTS
        const attemptsSnapshot =
            await getDocs(
                collection(db, "attempts")
            );

        for (const attemptDoc of attemptsSnapshot.docs) {

            const data =
                attemptDoc.data();

            if (data.weekId === weekId) {

                await deleteDoc(
                    attemptDoc.ref
                );
            }
        }
    };