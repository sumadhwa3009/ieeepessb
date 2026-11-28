import Dialog from "./Dialog.jsx";
import { InlineSpinner } from "./LoadingState.jsx";
import styles from "../styles/Common.module.css";

export default function ConfirmDialog({
  title,
  children,
  confirmLabel = "Confirm",
  busyLabel = "Working…",
  danger = false,
  busy = false,
  error = null,
  onConfirm,
  onCancel,
}) {
  return (
    <Dialog title={title} onClose={busy ? undefined : onCancel} dismissible={!busy}>
      <div>{children}</div>
      {error && (
        <p role="alert" style={{ color: "#a31f1f", fontWeight: 600, marginTop: "0.9rem" }}>
          {error}
        </p>
      )}
      <div className={styles.dialogActions}>
        <button type="button" className={styles.btnOutline} onClick={onCancel} disabled={busy}>
          Cancel
        </button>
        <button type="button" className={danger ? styles.btnDanger : styles.btn} onClick={onConfirm} disabled={busy}>
          {busy ? (
            <>
              <InlineSpinner /> {busyLabel}
            </>
          ) : (
            confirmLabel
          )}
        </button>
      </div>
    </Dialog>
  );
}
