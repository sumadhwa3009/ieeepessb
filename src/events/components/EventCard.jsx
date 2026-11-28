import { Link } from "react-router-dom";
import { ArrowRight, CalendarDays, MapPin } from "lucide-react";
import { paths } from "../config.js";
import { formatDateRange } from "../lib/dates.js";
import { getRegistrationState } from "../lib/lifecycle.js";
import { RegistrationStateBadge } from "./StatusBadges.jsx";
import styles from "../styles/Public.module.css";

export default function EventCard({ event, now }) {
  const state = getRegistrationState(event, { now });
  return (
    <Link to={paths.event(event.id)} className={styles.eventCard} aria-label={`${event.title} — ${state.label}. View details`}>
      <span className={styles.cardGlow} aria-hidden="true" />
      {event.bannerUrl && <img className={styles.cardBanner} src={event.bannerUrl} alt="" loading="lazy" />}
      <span className={styles.cardTop}>
        <span className={styles.eyebrow}>IEEE PES EVENT</span>
        <RegistrationStateBadge state={state} />
      </span>
      <span className={styles.cardTitle}>{event.title}</span>
      <span className={styles.cardMeta}>
        <span className={styles.metaRow}>
          <CalendarDays size={16} aria-hidden="true" />
          {formatDateRange(event.startDate, event.endDate)}
        </span>
        <span className={styles.metaRow}>
          <MapPin size={16} aria-hidden="true" />
          {event.venue}
        </span>
      </span>
      {event.shortDescription && <span className={styles.cardDesc}>{event.shortDescription}</span>}
      <span className={styles.cardCta}>
        Details <ArrowRight size={16} aria-hidden="true" />
      </span>
    </Link>
  );
}
