import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ExternalLink, Pencil, Plus, Trash2, Users } from "lucide-react";
import { useAsyncData } from "../hooks/useAsyncData.js";
import { deleteDraftEvent, listAllEvents } from "../services/eventAdminService.js";
import { countRegistrations } from "../services/eventRegistrationService.js";
import { EVENT_STATUS } from "../constants.js";
import { formatDateRange } from "../lib/dates.js";
import { friendlyMessage } from "../lib/errors.js";
import { paths } from "../config.js";
import AdminGuard from "../components/AdminGuard.jsx";
import AdminHero from "../components/AdminHero.jsx";
import ConfirmDialog from "../components/ConfirmDialog.jsx";
import ErrorState from "../components/ErrorState.jsx";
import LoadingState from "../components/LoadingState.jsx";
import { EventStatusBadge } from "../components/StatusBadges.jsx";
import { usesInternalRegistration } from "../lib/lifecycle.js";
import commonStyles from "../styles/Common.module.css";
import styles from "../styles/Admin.module.css";

function EventsList() {
  const load = useCallback(() => listAllEvents(), []);
  const { data: events, loading, error, reload } = useAsyncData(load);
  const [counts, setCounts] = useState({});
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState(null);

  // One cheap aggregation read per event (no documents downloaded).
  useEffect(() => {
    if (!events) return;
    let cancelled = false;
    events.filter(usesInternalRegistration).forEach(async (e) => {
      try {
        const n = await countRegistrations(e.id);
        if (!cancelled) setCounts((c) => ({ ...c, [e.id]: n }));
      } catch {
        if (!cancelled) setCounts((c) => ({ ...c, [e.id]: null }));
      }
    });
    return () => { cancelled = true; };
  }, [events]);

  const confirmDelete = async () => {
    setDeleting(true);
    setDeleteError(null);
    try {
      await deleteDraftEvent(toDelete.id);
      setToDelete(null);
      reload();
    } catch (err) {
      setDeleteError(friendlyMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <>
      <div className={styles.toolbar}>
        <div>
          <Link to="/admin" className={styles.breadcrumb}>Back to dashboard</Link>
          <h1 className={styles.heading}>Events</h1>
        </div>
        <Link to={paths.adminNew()} className={commonStyles.btn}><Plus size={18} aria-hidden="true" /> Create event</Link>
      </div>

      {loading && <LoadingState label="Loading events…" />}
      {error && <ErrorState error={error} title="We couldn't load events" onRetry={reload} />}
      {!loading && !error && events?.length === 0 && (
        <div className={`${commonStyles.emptyState} ${styles.eventEmptyState}`}><p>No events yet. Create your first event to start collecting registrations.</p></div>
      )}

      {!loading && !error && events?.length > 0 && (
        <ul className={styles.eventRows} style={{ listStyle: "none", padding: 0 }}>
          {events.map((e) => (
            <li key={e.id} className={`${commonStyles.card} ${styles.eventRow}`}>
              <div>
                <div className={styles.eventRowTitle}>{e.title}</div>
                <div className={styles.eventRowMeta}>
                  {formatDateRange(e.startDate, e.endDate)} · {e.venue} · /events/{e.id}
                </div>
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: "0.4rem", alignItems: "flex-start" }}>
                <EventStatusBadge status={e.status} />
                <span className={commonStyles.cardSubtle}>
                  {counts[e.id] === undefined ? "Counting…" : counts[e.id] === null ? "Count unavailable" : `${counts[e.id]} registered`}
                </span>
              </div>
              <div className={styles.rowActions}>
                <Link to={paths.adminEdit(e.id)} className={`${commonStyles.btnOutline} ${commonStyles.btnSmall}`}><Pencil size={14} aria-hidden="true" /> Edit</Link>
                {usesInternalRegistration(e) && <Link to={paths.adminRegistrations(e.id)} className={`${commonStyles.btnOutline} ${commonStyles.btnSmall}`}><Users size={14} aria-hidden="true" /> Registrations</Link>}
                {e.isPublic && <Link to={paths.event(e.id)} className={`${commonStyles.btnGhost} ${commonStyles.btnSmall}`}><ExternalLink size={14} aria-hidden="true" /> View</Link>}
                {e.status === EVENT_STATUS.DRAFT && (
                  <button type="button" className={`${commonStyles.btnGhost} ${commonStyles.btnSmall}`} onClick={() => { setDeleteError(null); setToDelete(e); }} aria-label={`Delete draft ${e.title}`}>
                    <Trash2 size={14} aria-hidden="true" /> Delete
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}

      {toDelete && (
        <ConfirmDialog title="Delete draft event?" confirmLabel="Delete event" busyLabel="Deleting event…" danger busy={deleting} error={deleteError}
          onCancel={() => setToDelete(null)} onConfirm={confirmDelete}>
          <p>“{toDelete.title}” will be permanently deleted. This cannot be undone.</p>
        </ConfirmDialog>
      )}
    </>
  );
}

export default function AdminEventsPage() {
  return (
    <><AdminHero title="Event Management" subtitle="Create events and manage registrations." /><AdminGuard><EventsList /></AdminGuard></>
  );
}
