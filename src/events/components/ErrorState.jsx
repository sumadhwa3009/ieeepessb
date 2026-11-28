import { AlertTriangle } from "lucide-react";
import styles from "../styles/Common.module.css";

export default function ErrorState({ error, title = "Something went wrong", onRetry, children }) {
  return (
    <div className={`${styles.card} ${styles.state}`} role="alert">
      <AlertTriangle size={36} aria-hidden="true" color="#a31f1f" />
      <h2 className={styles.cardTitle}>{title}</h2>
      <p>{error?.message || "Please try again."}</p>
      <div className={styles.btnRow}>
        {onRetry && (
          <button type="button" className={styles.btn} onClick={onRetry}>
            Try again
          </button>
        )}
        {children}
      </div>
    </div>
  );
}
