import styles
  from "../styles/AdminPanel.module.css";

export default function LeaderboardCard({
  leaderboard,
}) {

  if (!leaderboard.length) {
    return <p>No leaderboard data yet.</p>;
  }

  const topThree =
    leaderboard.slice(0, 3);

  const remaining =
    leaderboard.slice(3);

  return (
    <div>

      <h2 className={styles.sectionTitle}>
        🏆 Leaderboard
      </h2>

      {/* TOP 3 */}
      <div className={styles.podiumGrid}>

        {topThree.map((user, index) => (

          <div
            key={user.usn}
            className={`
              ${styles.podiumCard}

              ${index === 0
                ? styles.gold
                : index === 1
                  ? styles.silver
                  : styles.bronze
              }
            `}
          >

            <h3>
              {index === 0
                ? "🥇"
                : index === 1
                  ? "🥈"
                  : "🥉"}
            </h3>

            <h2>#{user.rank}</h2>

            <h3 className={styles.leaderboardName}>
              {user.name}
            </h3>

            <p className={styles.leaderboardUSN}>
              {user.usn}
            </p>

            <h4>
              {user.totalScore} pts
            </h4>

          </div>
        ))}

      </div>

      {/* REMAINING USERS */}
      <div className={styles.rankList}>

        {remaining.map((user) => (

          <div
            key={user.usn}
            className={styles.rankCard}
          >

            <div>
              <h3>#{user.rank}</h3>
              <h3>
                {user.name}
              </h3>
              <p>{user.usn}</p>
            </div>

            <h4>
              {user.totalScore} pts
            </h4>

          </div>
        ))}

      </div>

    </div>
  );
}