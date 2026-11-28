import { useCallback } from "react";
import { useAsyncData } from "../hooks/useAsyncData.js";
import { useDocumentMeta } from "../hooks/useDocumentMeta.js";
import { useNow } from "../hooks/useNow.js";
import { listPublicEvents } from "../services/eventService.js";
import { paths } from "../config.js";
import EventCard from "../components/EventCard.jsx";
import ErrorState from "../components/ErrorState.jsx";
import LoadingState from "../components/LoadingState.jsx";
import styles from "../styles/Public.module.css";
import commonStyles from "../styles/Common.module.css";

/**
 * Public listing of events published through the registration system.
 * Also exported as <OpenEventsSection /> pieces so the existing Events page
 * can embed it later if desired.
 */
export default function EventsListPage() {
  useDocumentMeta({
    title: "Event Registrations",
    description: "Register for upcoming IEEE PES Student Branch events, workshops and competitions.",
    path: paths.list(),
  });
  const load = useCallback(() => listPublicEvents(), []);
  const { data: events, loading, error, reload } = useAsyncData(load);
  const now = useNow();

  return (
    <div>
      <section className="hero small-hero">
        <div className="hero-content">
          <h1>Event Registration</h1>
          <p>Workshops, competitions and talks by the IEEE PES Student Branch</p>
        </div>
      </section>

      <div className={commonStyles.pageWide}>
        {loading && <LoadingState label="Loading events…" />}
        {error && <ErrorState error={error} title="We couldn't load events" onRetry={reload} />}
        {!loading && !error && events?.length === 0 && (
          <div className={commonStyles.emptyState}>
            <p>No events are open right now. Something powerful is charging up — stay tuned!</p>
          </div>
        )}
        {!loading && !error && events?.length > 0 && (
          <div className={styles.grid}>
            {events.map((event) => (
              <EventCard key={event.id} event={event} now={now} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
