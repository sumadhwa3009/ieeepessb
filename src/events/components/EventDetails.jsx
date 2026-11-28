import { CalendarClock, CalendarDays, MapPin } from "lucide-react";
import { formatDateRange, formatDateTime } from "../lib/dates.js";
import styles from "../styles/Public.module.css";

/** Key facts list (used in the sidebar and on the register page). */
export function EventFacts({ event }) {
  return (
    <dl className={styles.factList}>
      <div className={styles.fact}>
        <dt>
          <CalendarDays size={14} aria-hidden="true" style={{ verticalAlign: "-2px" }} /> When
        </dt>
        <dd>{formatDateRange(event.startDate, event.endDate)}</dd>
      </div>
      <div className={styles.fact}>
        <dt>
          <MapPin size={14} aria-hidden="true" style={{ verticalAlign: "-2px" }} /> Venue
        </dt>
        <dd>{event.venue}</dd>
      </div>
      <div className={styles.fact}>
        <dt>
          <CalendarClock size={14} aria-hidden="true" style={{ verticalAlign: "-2px" }} /> Register by
        </dt>
        <dd>{formatDateTime(event.registrationDeadline)}</dd>
      </div>
    </dl>
  );
}

/** Banner + description body. Text is rendered as plain text (never as HTML). */
export default function EventDetails({ event }) {
  return (
    <div>
      {event.bannerUrl && <img className={styles.banner} src={event.bannerUrl} alt={`${event.title} banner`} />}
      {event.description ? (
        <p className={styles.prose}>{event.description}</p>
      ) : (
        event.shortDescription && <p className={styles.prose}>{event.shortDescription}</p>
      )}
    </div>
  );
}
