import { EVENT_STATUS, EVENT_STATUS_LABELS } from "../constants.js";
import styles from "../styles/Common.module.css";

const STATUS_TONE = {
  [EVENT_STATUS.DRAFT]: "neutral",
  [EVENT_STATUS.PUBLISHED]: "info",
  [EVENT_STATUS.REGISTRATION_OPEN]: "success",
  [EVENT_STATUS.REGISTRATION_CLOSED]: "warning",
  [EVENT_STATUS.COMPLETED]: "neutral",
};

/** Admin-facing lifecycle badge. */
export function EventStatusBadge({ status }) {
  return (
    <span className={`${styles.badge} ${styles[`tone_${STATUS_TONE[status] || "neutral"}`]}`}>
      {EVENT_STATUS_LABELS[status] || status}
    </span>
  );
}

/** Participant-facing registration state badge (from getRegistrationState). */
export function RegistrationStateBadge({ state }) {
  return <span className={`${styles.badge} ${styles[`tone_${state.tone}`]}`}>{state.label}</span>;
}
