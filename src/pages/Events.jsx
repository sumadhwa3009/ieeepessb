import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  CalendarDays,
  X,
} from "lucide-react";

import eventsData from "../data/eventsData";
import { listWebsiteEvents, mergeWebsiteEvents } from "../events/services/publicWebsiteEventService.js";
import styles from "../styles/Events.module.css";

/*
 * Return today's local calendar date as YYYY-MM-DD.
 * Comparing date-only strings avoids timezone edge cases caused by
 * converting event dates to UTC Date objects.
 */
function getTodayDateKey() {
  const today = new Date();

  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

/*
 * Determine an event's lifecycle state.
 *
 * Normal events are automatically classified from startDate/endDate.
 * statusOverride is used only for exceptional/legacy events whose exact
 * date is unavailable in the source material.
 */
function getEventState(event, todayKey) {
  if (event.statusOverride) {
    return event.statusOverride;
  }

  if (!event.startDate) {
    return "past";
  }

  const endDate = event.endDate || event.startDate;

  if (todayKey < event.startDate) {
    return "upcoming";
  }

  if (todayKey > endDate) {
    return "past";
  }

  return "ongoing";
}

export default function Events() {
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [events, setEvents] = useState(eventsData);

  const todayKey = getTodayDateKey();

  /*
   * Categorise the same eventsData array dynamically.
   * No event needs to be manually moved between JSX sections.
   */
  const { upcomingEvents, pastEvents } = useMemo(() => {
    const upcoming = [];
    const past = [];

    events.forEach((event) => {
      const state = getEventState(event, todayKey);

      if (state === "upcoming" || state === "ongoing") {
        upcoming.push({
          ...event,
          lifecycleState: state,
        });
      } else {
        past.push({
          ...event,
          lifecycleState: "past",
        });
      }
    });

    /*
     * Upcoming events: soonest first.
     * Past events: most recent first.
     * Events using statusOverride are placed after dated events because
     * their exact source date is unavailable.
     */
    upcoming.sort((a, b) => {
      if (!a.startDate) return 1;
      if (!b.startDate) return -1;
      return a.startDate.localeCompare(b.startDate);
    });

    past.sort((a, b) => {
      if (!a.endDate) return 1;
      if (!b.endDate) return -1;
      return b.endDate.localeCompare(a.endDate);
    });

    return {
      upcomingEvents: upcoming,
      pastEvents: past,
    };
  }, [events, todayKey]);

  useEffect(() => {
    document.title = "Events | IEEE PES BMSIT&M";
  }, []);

  // Managed events become canonical after migration. The established catalogue
  // remains a read-only fallback until then or if Firestore denies the read.
  useEffect(() => {
    let cancelled = false;
    listWebsiteEvents()
      .then((managedEvents) => {
        if (!cancelled && managedEvents.length) setEvents(mergeWebsiteEvents(managedEvents, eventsData));
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, []);

  /*
   * Lock page scrolling while the modal is open and support Escape.
   */
  useEffect(() => {
    if (!selectedEvent) {
      return undefined;
    }

    const previousOverflow = document.body.style.overflow;

    document.body.style.overflow = "hidden";

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setSelectedEvent(null);
      }
    };

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [selectedEvent]);

  const renderEventCard = (event) => (
    <button
      key={event.id}
      type="button"
      className={styles["event-card"]}
      onClick={() => setSelectedEvent(event)}
      aria-label={`View details for ${event.title}`}
    >
      <span
        className={styles.cardGlow}
        aria-hidden="true"
      />

      <span className={styles.cardContent}>
        <span className={styles.cardTopRow}>
          <span className={styles.cardEyebrow}>
            IEEE PES EVENT
          </span>

          {event.lifecycleState === "ongoing" && (
            <span className={styles.ongoingBadge}>
              Ongoing
            </span>
          )}
        </span>

        <span className={styles.cardTitle}>
          {event.title}
        </span>

        <span className={styles["event-date"]}>
          <CalendarDays
            size={16}
            strokeWidth={2}
            aria-hidden="true"
          />

          {event.displayDate}
        </span>

        <span className={styles.cardDescription}>
          {event.shortDescription}
        </span>
      </span>

      <span
        className={styles.cardHint}
        aria-hidden="true"
      >
        <ArrowRight
          size={18}
          strokeWidth={2}
        />
      </span>
    </button>
  );

  return (
    <main>
      {/* =========================
          HERO
          ========================= */}

      <section className="hero small-hero">
        <div className="hero-content">
          <h1>Our Events</h1>

          <p>
            Workshops, seminars, and conferences by
            IEEE PES Student Branch
          </p>
        </div>
      </section>

      {/* =========================
          UPCOMING EVENTS
          ========================= */}

      <section className={styles.section}>
        <h2 className={styles["section-title"]}>
          Upcoming Events
        </h2>

        {upcomingEvents.length > 0 ? (
          <div className={styles["events-grid"]}>
            {upcomingEvents.map(renderEventCard)}
          </div>
        ) : (
          <div className={styles.emptyState}>
            <span className={styles.emptyStateEyebrow}>
              NOTHING SCHEDULED YET
            </span>

            <p>
              Something powerful is charging up...
              Stay tuned!
            </p>
          </div>
        )}
      </section>

      {/* =========================
          PAST EVENTS
          ========================= */}

      <section className={styles.section}>
        <h2 className={styles["section-title"]}>
          Past Events
        </h2>

        {pastEvents.length > 0 ? (
          <div className={styles["events-grid"]}>
            {pastEvents.map(renderEventCard)}
          </div>
        ) : (
          <div className={styles.emptyState}>
            <p>
              Our past events will appear here.
            </p>
          </div>
        )}
      </section>

      {/* =========================
          EVENT DETAILS MODAL
          ========================= */}

      {selectedEvent && (
        <div
          className={styles.modalBackdrop}
          role="presentation"
          onMouseDown={() => setSelectedEvent(null)}
        >
          <section
            className={styles.eventModal}
            role="dialog"
            aria-modal="true"
            aria-labelledby="event-modal-title"
            onMouseDown={(event) =>
              event.stopPropagation()
            }
          >
            <button
              type="button"
              className={styles.closeButton}
              onClick={() =>
                setSelectedEvent(null)
              }
              aria-label="Close event details"
            >
              <X
                size={20}
                strokeWidth={2}
              />
            </button>

            <span
              className={styles.modalGlowTop}
              aria-hidden="true"
            />

            <span
              className={styles.modalGlowBottom}
              aria-hidden="true"
            />

            <div className={styles.modalContent}>
              <div className={styles.modalHeader}>
                <span className={styles.modalEyebrow}>
                  IEEE PES EVENT
                </span>

                <div className={styles.modalStatusRow}>
                  {selectedEvent.lifecycleState ===
                    "ongoing" && (
                    <span
                      className={styles.modalStatus}
                    >
                      Ongoing
                    </span>
                  )}
                </div>

                <h2 id="event-modal-title">
                  {selectedEvent.title}
                </h2>

                <div className={styles.modalMeta}>
                  <span>
                    <CalendarDays
                      size={17}
                      strokeWidth={2}
                      aria-hidden="true"
                    />

                    {selectedEvent.displayDate}
                  </span>
                </div>
              </div>

              <div className={styles.modalDivider} />

              <div
                className={styles.descriptionBlock}
              >
                <span
                  className={styles.contentLabel}
                >
                  About the Event
                </span>

                <p>
                  {selectedEvent.description}
                </p>
              </div>

              {selectedEvent.vtoolsUrl && (
                <a
                  href={selectedEvent.vtoolsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={styles.sourceLink}
                >
                  View official IEEE event report
                  <ArrowRight
                    size={15}
                    strokeWidth={2}
                    aria-hidden="true"
                  />
                </a>
              )}

              {/*
               * Upcoming events can eventually use registrationUrl.
               * Past events expose the Gallery action instead.
               */}
              {selectedEvent.lifecycleState ===
                "past" ? (
                <div
                  className={styles.galleryAction}
                >
                  <div
                    className={
                      styles.galleryActionText
                    }
                  >
                    <span
                      className={
                        styles.contentLabel
                      }
                    >
                      Event Moments
                    </span>

                    <p>
                      Explore photographs captured
                      from this event.
                    </p>
                  </div>

                  <Link
                    to={`/gallery?event=${encodeURIComponent(
                      selectedEvent.galleryQuery
                    )}`}
                    className={styles.galleryLink}
                    onClick={() =>
                      setSelectedEvent(null)
                    }
                  >
                    <span>
                      Explore Gallery
                    </span>

                    <ArrowRight
                      size={17}
                      strokeWidth={2}
                      aria-hidden="true"
                    />
                  </Link>
                </div>
              ) : (
                <div
                  className={styles.upcomingAction}
                >
                  <span
                    className={styles.contentLabel}
                  >
                    Coming Up
                  </span>

                  <p>
                    Event information will be
                    updated here as the programme
                    approaches.
                  </p>

                  {selectedEvent.registrationRoute ? (
                    <Link
                      to={selectedEvent.registrationRoute}
                      className={styles.galleryLink}
                      onClick={() => setSelectedEvent(null)}
                    >
                      <span>Register</span>
                      <ArrowRight size={17} strokeWidth={2} aria-hidden="true" />
                    </Link>
                  ) : selectedEvent.registrationUrl && (
                    <a
                      href={
                        selectedEvent.registrationUrl
                      }
                      target="_blank"
                      rel="noopener noreferrer"
                      className={
                        styles.galleryLink
                      }
                    >
                      <span>
                        Register
                      </span>

                      <ArrowRight
                        size={17}
                        strokeWidth={2}
                        aria-hidden="true"
                      />
                    </a>
                  )}
                </div>
              )}
            </div>
          </section>
        </div>
      )}
    </main>
  );
}
