import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  CalendarDays,
  X,
} from "lucide-react";

import eventsData from "../data/eventsData";
import styles from "../styles/Events.module.css";

export default function Events() {
  const [selectedEvent, setSelectedEvent] = useState(null);

  useEffect(() => {
    document.title = "Events | IEEE PES BMSIT&M";
  }, []);

  /*
   * Lock page scrolling while the event modal is open.
   * Escape closes the modal.
   */
  useEffect(() => {
    if (!selectedEvent) {
      return undefined;
    }

    const previousOverflow =
      document.body.style.overflow;

    document.body.style.overflow = "hidden";

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setSelectedEvent(null);
      }
    };

    document.addEventListener(
      "keydown",
      handleKeyDown
    );

    return () => {
      document.body.style.overflow =
        previousOverflow;

      document.removeEventListener(
        "keydown",
        handleKeyDown
      );
    };
  }, [selectedEvent]);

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

        <p className={styles.sectionIntro}>
          Something powerful is charging up...
          Stay tuned!
        </p>
      </section>

      {/* =========================
          PAST EVENTS
          ========================= */}

      <section className={styles.section}>
        <h2 className={styles["section-title"]}>
          Past Events
        </h2>

        <div className={styles["events-grid"]}>
          {eventsData.map((event) => (
            <button
              key={event.id}
              type="button"
              className={styles["event-card"]}
              onClick={() =>
                setSelectedEvent(event)
              }
              aria-label={`View details for ${event.title}`}
            >
              {/* Decorative glass glow */}
              <span
                className={styles.cardGlow}
                aria-hidden="true"
              />

              <span className={styles.cardContent}>
                <span
                  className={styles.cardEyebrow}
                >
                  IEEE PES EVENT
                </span>

                <span
                  className={styles.cardTitle}
                >
                  {event.title}
                </span>

                <span
                  className={styles["event-date"]}
                >
                  <CalendarDays
                    size={16}
                    strokeWidth={2}
                    aria-hidden="true"
                  />

                  {event.date}
                </span>

                <span className={styles.cardDescription}>
                  {event.shortDescription}
                </span>
              </span>

              {/* Subtle interaction indicator */}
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
          ))}
        </div>
      </section>

      {/* =========================
          EVENT DETAILS MODAL
          ========================= */}

      {selectedEvent && (
        <div
          className={styles.modalBackdrop}
          role="presentation"
          onMouseDown={() =>
            setSelectedEvent(null)
          }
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
            {/* =====================
                CLOSE
                ===================== */}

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

            {/* Decorative glass glow */}
            <span
              className={styles.modalGlowTop}
              aria-hidden="true"
            />

            <span
              className={styles.modalGlowBottom}
              aria-hidden="true"
            />

            <div className={styles.modalContent}>
              {/* =====================
                  HEADER
                  ===================== */}

              <div className={styles.modalHeader}>
                <span
                  className={styles.modalEyebrow}
                >
                  IEEE PES EVENT
                </span>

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

                    {selectedEvent.date}
                  </span>
                </div>
              </div>

              <div
                className={styles.modalDivider}
              />

              {/* =====================
                  DESCRIPTION
                  ===================== */}

              <div
                className={
                  styles.descriptionBlock
                }
              >
                <span
                  className={
                    styles.contentLabel
                  }
                >
                  About the Event
                </span>

                <p>
                  {selectedEvent.description}
                </p>
              </div>

              {/* =====================
                  SOURCE
                  ===================== */}

              {selectedEvent.vtoolsUrl && (
                <a
                  href={
                    selectedEvent.vtoolsUrl
                  }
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

              {/* =====================
                  GALLERY ACTION
                  ===================== */}

              <div
                className={
                  styles.galleryAction
                }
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
                  className={
                    styles.galleryLink
                  }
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
            </div>
          </section>
        </div>
      )}
    </main>
  );
}