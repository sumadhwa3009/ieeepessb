import {
  collection,
  query,
  where,
  getDocs,
} from "firebase/firestore";

import { db } from "../../firebase";

export const fetchActiveQuiz =
  async () => {

    const q = query(
      collection(db, "weekly_quizzes"),
      where("isActive", "==", true),
      where("isResultPublished", "==", false)
    );

    const snapshot =
      await getDocs(q);

    if (snapshot.empty) {
      return null;
    }

    const quizDoc =
      snapshot.docs[0];

    return {
      id: quizDoc.id,
      ...quizDoc.data(),
    };
  };
