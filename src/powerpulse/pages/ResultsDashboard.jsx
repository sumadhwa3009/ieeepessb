import { useState } from "react";

import { getResult }
  from "../services/resultService";

import { getLeaderboard }
  from "../services/leaderboardService";

import LeaderboardCard
  from "../components/LeaderboardCard";

import styles
  from "../styles/AdminPanel.module.css";

export default function ResultsDashboard() {

  const [usn, setUsn] = useState("");
  const [result, setResult] = useState(null);
  const [leaderboard, setLeaderboard] =
    useState([]);

  const handleFetchResult = async () => {
    try {

      const activeQuiz =
        leaderboard[0]?.weekId;

      const data = await getResult(
        activeQuiz,
        usn
      );

      setResult(data);

      const lb =
        await getLeaderboard("2026-W18");

      setLeaderboard(lb);

    } catch (error) {
      alert(error.message);
    }
  };

  return (
    <main>

      {/* ✅ SAME HERO */}
      <section className="hero small-hero">
        <div className="hero-content">
          <h1>Power Pulse Results ⚡</h1>

          <p>
            View your score, streak and leaderboard
            ranking
          </p>
        </div>
      </section>

      {/* ✅ MAIN SECTION */}
      <section className={styles.container}>

        <div className={styles.formCard}>

          <input
            type="text"
            placeholder="Enter USN"
            value={usn}
            className={styles.input}
            onChange={(e) =>
              setUsn(e.target.value)
            }
          />

          <button
            onClick={handleFetchResult}
            className={`${styles.button} ${styles.primary}`}
          >
            View Results
          </button>

          {result && (
            <div className={styles.resultCard}>

              <h2>
                Weekly Score:
                {" "}
                {result.weeklyScore}
              </h2>

              <h3>
                Total Score:
                {" "}
                {result.totalScore}
              </h3>

              <h3>
                Streak:
                {" "}
                {result.streak}
              </h3>

              <h3>
                Correct Answers:
                {" "}
                {result.correctCount}
              </h3>

              {result.detailedResults.map(
                (item, index) => (
                  <div
                    key={index}
                    className={styles.resultQuestion}
                  >
                    <h4>{item.question}</h4>

                    <p>
                      Your Answer:
                      <span
                        className={
                          item.isCorrect
                            ? styles.correctAnswer
                            : styles.wrongAnswer
                        }
                      >
                        {" "}
                        {item.selectedAnswer}
                      </span>
                    </p>

                    <p>
                      Correct Answer:
                      <span
                        className={styles.correctAnswer}
                      >
                        {" "}
                        {item.correctAnswer}
                      </span>
                    </p>

                    <p>
                      Explanation:
                      {" "}
                      {item.explanation}
                    </p>
                  </div>
                )
              )}
            </div>
          )}

        </div>

        {/* ✅ LEADERBOARD */}
        {leaderboard.length > 0 && (
          <div className={styles.leaderboardSection}>
            <LeaderboardCard
              leaderboard={leaderboard}
            />
          </div>
        )}

      </section>
    </main>
  );
}