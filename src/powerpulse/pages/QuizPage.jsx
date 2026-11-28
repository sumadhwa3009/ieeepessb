import { useEffect, useState } from "react";
import QuestionCard from "../components/QuestionCard";

import styles from "../styles/QuizPage.module.css";

import { fetchActiveQuiz } from "../services/quizService";

export default function QuizPage({ user, onSubmitQuiz }) {

  const [quizData, setQuizData] = useState(null);
  const [answers, setAnswers] = useState({});
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] =
    useState(false);

  useEffect(() => {
    const loadQuiz = async () => {
      const quiz = await fetchActiveQuiz();
      setQuizData(quiz);
      setLoading(false);
    };

    loadQuiz();
  }, []);

  useEffect(() => {

    document.title =
        `${quizData?.title || "Quiz"} | Power Pulse`;

}, [quizData]);

  const handleOptionSelect = (questionId, option) => {
    setAnswers((prev) => ({
      ...prev,
      [questionId]: option,
    }));
  };

  const handleSubmit = async () => {
    if (
      Object.keys(answers).length !== quizData.questions.length
    ) {
      alert("Please answer all questions");
      return;
    }

    const submissionData = {
      user,
      weekId: quizData.weekId,
      answers,
    };

    setSubmitting(true);

    try {
      await onSubmitQuiz(
        submissionData
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <p>Fetching Pulse......</p>;
  }

  if (!quizData) {
    return <p>No active pulse is available.</p>;
  }

  return (
    <div className={styles.quizContainer}>
      <h2 className={styles.title}>{quizData.title}</h2>

      {quizData.questions.map((question) => (
        <div key={question.id} className={styles.questionCard}>
          <QuestionCard
            questionData={question}
            selectedAnswer={answers[question.id]}
            onSelect={handleOptionSelect}
          />
        </div>
      ))}

      <button
        className={styles.submitButton}
        onClick={handleSubmit}
        disabled={submitting}
      >
        {submitting
          ? "Submitting Pulse..."
          : "Submit Pulse"}
      </button>
    </div>
  );
}