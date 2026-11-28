import { useState } from "react";
import { EVENT_STATUS, EVENT_STATUS_LABELS } from "../constants.js";
import { getAvailableTransitions } from "../lib/lifecycle.js";
import { friendlyMessage } from "../lib/errors.js";
import Alert from "./Alert.jsx";
import ConfirmDialog from "./ConfirmDialog.jsx";
import { InlineSpinner } from "./LoadingState.jsx";
import { EventStatusBadge } from "./StatusBadges.jsx";
import commonStyles from "../styles/Common.module.css";
import styles from "../styles/Admin.module.css";

const STAGES = [
  EVENT_STATUS.DRAFT,
  EVENT_STATUS.PUBLISHED,
  EVENT_STATUS.REGISTRATION_OPEN,
  EVENT_STATUS.REGISTRATION_CLOSED,
  EVENT_STATUS.COMPLETED,
];

const CONFIRM_COPY = {
  DRAFT: "Unpublishing hides this event from the public. Existing registrations are kept, but no one can register until you publish and open registration again.",
  COMPLETED: "Marking the event as completed is final — registration cannot be re-opened afterwards.",
  REGISTRATION_CLOSED: "Participants will no longer be able to register until you re-open registration.",
};

/**
 * Shows the event's lifecycle position and the transitions the state machine
 * currently allows. Disabled (with a reason) when a transition's preconditions
 * aren't met, or when there are unsaved edits.
 */
export default function LifecyclePanel({ event, dirty, onTransition }) {
  const [pending, setPending] = useState(null); // transition awaiting confirmation
  const [busyTo, setBusyTo] = useState(null);
  const [error, setError] = useState(null);

  const transitions = getAvailableTransitions(event);
  const currentIndex = STAGES.indexOf(event.status);

  const run = async (t) => {
    setBusyTo(t.to);
    setError(null);
    try {
      await onTransition(t.to);
      setPending(null);
    } catch (err) {
      setError(friendlyMessage(err));
    } finally {
      setBusyTo(null);
    }
  };

  const needsConfirm = (t) => ["DRAFT", "COMPLETED", "REGISTRATION_CLOSED"].includes(t.to);

  return (
    <aside className={`${commonStyles.card} ${styles.lifecycle}`} aria-labelledby="lifecycle-title">
      <h2 id="lifecycle-title" className={styles.panelTitle}>Event lifecycle</h2>
      <div className={styles.lifecycleStatus}>
        <EventStatusBadge status={event.status} />
        <ol className={styles.stages} aria-label="Lifecycle stages">
          {STAGES.map((s, i) => (
            <li
              key={s}
              className={`${styles.stage} ${i === currentIndex ? styles.stageCurrent : i < currentIndex ? styles.stagePast : ""}`}
              aria-current={i === currentIndex ? "step" : undefined}
            >
              <span className={styles.stageDot} aria-hidden="true" />
              {EVENT_STATUS_LABELS[s]}
            </li>
          ))}
        </ol>
      </div>

      {dirty && <Alert tone="warning">Save your changes before changing the event status.</Alert>}
      {error && <div style={{ marginTop: "0.75rem" }}><Alert tone="danger">{error}</Alert></div>}

      <div className={styles.lifecycleActions} style={{ marginTop: "1rem" }}>
        {transitions.length === 0 && <p className={commonStyles.cardSubtle}>This event is completed. No further changes to its status are possible.</p>}
        {transitions.map((t) => {
          const disabled = dirty || !!t.blockedReason || busyTo !== null;
          const cls = t.variant === "danger" ? commonStyles.btnDanger : t.variant === "outline" ? commonStyles.btnOutline : commonStyles.btn;
          return (
            <div key={t.to}>
              <button
                type="button"
                className={`${cls} ${commonStyles.btnBlock}`}
                disabled={disabled}
                aria-busy={busyTo === t.to}
                onClick={() => (needsConfirm(t) ? setPending(t) : run(t))}
              >
                {busyTo === t.to ? (<><InlineSpinner /> {t.busy}</>) : t.label}
              </button>
              {t.blockedReason && <p className={styles.blocked}>{t.blockedReason}</p>}
            </div>
          );
        })}
      </div>

      {pending && (
        <ConfirmDialog
          title={pending.label}
          confirmLabel={pending.label}
          busyLabel={pending.busy}
          danger={pending.variant === "danger"}
          busy={busyTo === pending.to}
          error={error}
          onCancel={() => { setPending(null); setError(null); }}
          onConfirm={() => run(pending)}
        >
          <p>{CONFIRM_COPY[pending.to]}</p>
        </ConfirmDialog>
      )}
    </aside>
  );
}
