import { useEffect, useState }
    from "react";

import {
    getOrCreateResult,
} from "../services/resultService";

import ReactMarkdown
    from "react-markdown";

import styles
    from "../styles/ResultsExplanation.module.css";

export default function
    ParticipantResultSection({
        user,
        weekId,
    }) {

    const [result, setResult] =
        useState(null);

    const [loading, setLoading] =
        useState(true);

    const [activeQuiz, setActiveQuiz] =
        useState(null);

    useEffect(() => {

        loadResult();

    }, []);

    const loadResult = async () => {
        setLoading(true);
        try {
            if (!weekId) return;

            const cleanUSN = user.usn ? user.usn.trim().toUpperCase() : "";
            const expectedDocId = `${weekId}_${cleanUSN}`;

            // 🔍 This will print the exact key string directly to your browser console
            console.log("Checking Firestore for Document ID Key:", expectedDocId);

            const data = await getOrCreateResult(weekId, cleanUSN);
            setResult(data);

        } catch (error) {
            console.error("Error loading or generating results:", error);
        } finally {
            setLoading(false);
        }
    };

    if (loading) {

        return (
            <div className={styles.resultLoading}>
                Loading Results...
            </div>
        );
    }


    if (!result) {

        return (
            <div className={styles.emptyResult}>
                <h3>
                    Results Not Published Yet
                </h3>

                <p>
                    {activeQuiz?.isResultPublished
                        ? "Check explanations and performance."
                        : "Results will be available after publishing."}
                </p>
            </div>
        );
    }


    return (

        <div className={styles.resultContainer}>

            {/* HEADER */}
            <div className={styles.resultSummary}>

                <h2>
                    Power Pulse Results
                </h2>

                <p>
                    View your score,
                    streak and detailed
                    explanations below.
                </p>

            </div>

            {/* STATS */}
            <div className={styles.statsGrid}>

                <div className={styles.statCard}>
                    <h3>Weekly Score</h3>

                    <p>
                        {result.weeklyScore}
                    </p>
                </div>

                <div className={styles.statCard}>
                    <h3>Total Score</h3>

                    <p>
                        {result.totalScoreAfterQuiz}
                    </p>
                </div>

                <div className={styles.statCard}>
                    <h3>Current Streak</h3>

                    <p>
                        {result.streakAtThatTime}
                    </p>
                </div>

                <div className={styles.statCard}>
                    <h3>Correct Answers</h3>

                    <p>
                        {result.correctAnswers}
                    </p>
                </div>

            </div>

            {/* QUESTION RESULTS */}
            <div className={styles.answersSection}>

                <h2>
                    Answers & Explanations
                </h2>

                {result.detailedResults.map(
                    (item, index) => (

                        <div
                            key={index}

                            className={
                                item.isCorrect
                                    ? styles.correctResultCard
                                    : styles.wrongResultCard
                            }
                        >

                            {/* TOP */}
                            <div className={styles.resultTop}>

                                <h3>
                                    Question {index + 1}
                                </h3>

                                <span
                                    className={
                                        item.isCorrect
                                            ? styles.correctBadge
                                            : styles.wrongBadge
                                    }
                                >

                                    {item.isCorrect
                                        ? "✅ Correct"
                                        : "❌ Incorrect"}

                                </span>

                            </div>

                            {/* QUESTION */}
                            <p className={styles.questionText}>
                                <ReactMarkdown>
                                    {item.question}
                                </ReactMarkdown>
                            </p>

                            {/* ANSWERS */}
                            <div className={styles.answerBlock}>

                                <div>

                                    <h4>
                                        Your Answer
                                    </h4>

                                    <p
                                        className={
                                            item.isCorrect
                                                ? styles.correctAnswer
                                                : styles.wrongAnswer
                                        }
                                    >

                                        {item.selectedAnswer}

                                    </p>

                                </div>

                                <div>

                                    <h4>
                                        Correct Answer
                                    </h4>

                                    <p className={styles.correctAnswer}>

                                        {item.correctAnswer}

                                    </p>

                                </div>

                            </div>

                            {/* EXPLANATION */}
                            <div className={styles.explanationBox}>

                                <h4>
                                    Explanation
                                </h4>

                                <p>
                                    <ReactMarkdown>
                                        {item.explanation}
                                    </ReactMarkdown>
                                </p>

                            </div>

                        </div>
                    )
                )}

            </div>

        </div>
    );
}