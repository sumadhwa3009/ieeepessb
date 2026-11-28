import styles from "../styles/Common.module.css";

export default function LoadingState({ label = "Loading…" }) {
  return (
    <div className={styles.state} role="status" aria-live="polite">
      <div className={styles.spinner} aria-hidden="true" />
      <p>{label}</p>
    </div>
  );
}

export function InlineSpinner() {
  return <span className={styles.spinnerInline} aria-hidden="true" />;
}
