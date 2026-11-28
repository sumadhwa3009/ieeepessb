import styles from "../styles/QuizPage.module.css";

export default function SubmissionSuccess() {
  return (
    <div className={styles.successContainer}>
      <h1>✅ Quiz Submitted Successfully</h1>

      <p>
        Results and explanations will be released
        soon.
      </p>

      <p>Stay tuned for leaderboard updates ⚡</p>
    </div>
  );
}