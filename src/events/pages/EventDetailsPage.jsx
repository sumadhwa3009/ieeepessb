import { useCallback } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { useEventAuth } from "../hooks/AuthContext.jsx";
import { useAsyncData } from "../hooks/useAsyncData.js";
import { useDocumentMeta } from "../hooks/useDocumentMeta.js";
import { useNow } from "../hooks/useNow.js";
import { getEventBySlug } from "../services/eventService.js";
import { getMyRegistration } from "../services/eventRegistrationService.js";
import { REG_STATE, getRegistrationState, registrationConfig, usesInternalRegistration } from "../lib/lifecycle.js";
import { timeRemainingLabel } from "../lib/dates.js";
import { paths } from "../config.js";
import EventDetails, { EventFacts } from "../components/EventDetails.jsx";
import ErrorState from "../components/ErrorState.jsx";
import LoadingState from "../components/LoadingState.jsx";
import { RegistrationStateBadge } from "../components/StatusBadges.jsx";
import commonStyles from "../styles/Common.module.css";
import styles from "../styles/Public.module.css";

export default function EventDetailsPage() {
  const { eventSlug } = useParams();
  const { user } = useEventAuth();
  const now = useNow();

  const loadEvent = useCallback(() => getEventBySlug(eventSlug), [eventSlug]);
  const { data: event, loading, error, reload } = useAsyncData(loadEvent);

  // Only used to show "Already Registered" — failure here is non-fatal.
  const loadMine = useCallback(async () => {
    if (!user || !event) return null;
    try {
      return await getMyRegistration(event.id, user.uid);
    } catch {
      return null;
    }
  }, [user, event]);
  const { data: registration } = useAsyncData(loadMine, [user?.uid, event?.id]);

  useDocumentMeta({
    title: event?.title || "Event",
    description: event?.shortDescription || event?.description?.slice(0, 160),
    image: event?.bannerUrl || undefined,
    path: paths.event(eventSlug),
  });

  if (loading) return <div className={commonStyles.page}><LoadingState label="Loading event…" /></div>;
  if (error) {
    return (
      <div className={commonStyles.pageNarrow}>
        <ErrorState error={error} title="We couldn't load this event" onRetry={reload} />
      </div>
    );
  }
  if (!event) {
    return (
      <div className={commonStyles.pageNarrow}>
        <ErrorState title="Event not found" error={{ message: "This event doesn't exist or isn't published yet." }}>
          <Link to={paths.list()} className={commonStyles.btnOutline}>Browse events</Link>
        </ErrorState>
      </div>
    );
  }

  const state = getRegistrationState(event, { now, registration });
  const registrationConfigForEvent = registrationConfig(event);
  const internalRegistration = usesInternalRegistration(event);
  const remaining = state.code === REG_STATE.OPEN ? timeRemainingLabel(event.registrationDeadline, now) : "";

  return (
    <div>
      <section className="hero small-hero">
        <div className="hero-content">
          <h1>{event.title}</h1>
          {event.shortDescription && <p>{event.shortDescription}</p>}
        </div>
      </section>

      <div className={commonStyles.page}>
        <Link to={paths.list()} className={commonStyles.linkBtn} style={{ display: "inline-flex", gap: "0.35rem", alignItems: "center", marginBottom: "1.25rem" }}>
          <ArrowLeft size={16} aria-hidden="true" /> All events
        </Link>

        <div className={styles.detailLayout}>
          <article className={commonStyles.card}>
            <EventDetails event={event} />
          </article>

          <aside className={`${commonStyles.card} ${styles.sideCard}`} aria-label="Registration">
            <div className={styles.statusBox}>
              <RegistrationStateBadge state={state} />
              <p className={commonStyles.cardSubtle}>{state.message}</p>
              {remaining && <p className={styles.countdown}>{remaining} to register</p>}
            </div>
            <EventFacts event={event} />
            {state.code === REG_STATE.ALREADY_REGISTERED && internalRegistration ? (
              <Link to={paths.success(event.id)} className={`${commonStyles.btn} ${commonStyles.btnBlock}`}>
                View my registration
              </Link>
            ) : (state.code === REG_STATE.OPEN || state.code === REG_STATE.NOT_ELIGIBLE) && !internalRegistration && registrationConfigForEvent.externalUrl ? (
              <a href={registrationConfigForEvent.externalUrl} target="_blank" rel="noopener noreferrer" className={`${commonStyles.btn} ${commonStyles.btnBlock}`}>
                Register on external site
              </a>
            ) : (state.code === REG_STATE.OPEN || state.code === REG_STATE.NOT_ELIGIBLE) && internalRegistration ? (
              <Link to={paths.register(event.id)} className={`${commonStyles.btn} ${commonStyles.btnBlock}`}>
                Register now
              </Link>
            ) : (
              <button type="button" className={`${commonStyles.btn} ${commonStyles.btnBlock}`} disabled>
                {state.label}
              </button>
            )}
          </aside>
        </div>
      </div>
    </div>
  );
}
