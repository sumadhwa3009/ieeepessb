import { useCallback, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Download } from "lucide-react";
import { useAsyncData } from "../hooks/useAsyncData.js";
import { getEventForAdmin } from "../services/eventAdminService.js";
import {
  countRegistrations,
  countRegistrationsByType,
  countPresentRegistrations,
  listAllRegistrations,
  listRegistrationsPage,
} from "../services/eventRegistrationService.js";
import { PARTICIPANT_TYPE } from "../constants.js";
import { buildAttendanceCsv, buildRegistrationsCsv, buildResponseColumns } from "../lib/csv.js";
import { friendlyMessage, normalizeError } from "../lib/errors.js";
import { filterRegistrations } from "../lib/registrationFilters.js";
import { paths } from "../config.js";
import AdminGuard from "../components/AdminGuard.jsx";
import AdminHero from "../components/AdminHero.jsx";
import Alert from "../components/Alert.jsx";
import ErrorState from "../components/ErrorState.jsx";
import LoadingState, { InlineSpinner } from "../components/LoadingState.jsx";
import RegistrationDetailsDialog from "../components/RegistrationDetailsDialog.jsx";
import RegistrationFilters from "../components/RegistrationFilters.jsx";
import RegistrationTable from "../components/RegistrationTable.jsx";
import AttendanceScanner from "../components/AttendanceScanner.jsx";
import ManualAttendanceCheckIn from "../components/ManualAttendanceCheckIn.jsx";
import { EventStatusBadge } from "../components/StatusBadges.jsx";
import { usesInternalRegistration } from "../lib/lifecycle.js";
import commonStyles from "../styles/Common.module.css";
import styles from "../styles/Admin.module.css";

const DEFAULT_FILTERS = { search: "", participantType: "", sort: "newest" };

function Registrations() {
  const { eventId } = useParams();

  const load = useCallback(async () => {
    const event = await getEventForAdmin(eventId);
    if (!event) return null;
    if (!usesInternalRegistration(event)) {
      return { event, blocked: true, first: { items: [], cursor: null, hasMore: false }, total: 0, members: 0, present: 0 };
    }
    const [first, total, members, present] = await Promise.all([
      listRegistrationsPage(eventId),
      countRegistrations(eventId, "REGISTERED"),
      countRegistrationsByType(eventId, PARTICIPANT_TYPE.PES_MEMBER),
      countPresentRegistrations(eventId),
    ]);
    return { event, first, total, members, present };
  }, [eventId]);
  const { data, loading, error, reload } = useAsyncData(load);

  const [extra, setExtra] = useState({ items: [], cursor: null, hasMore: null });
  const [loadingMore, setLoadingMore] = useState(false);
  const [moreError, setMoreError] = useState(null);
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [selected, setSelected] = useState(null);
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState(null);

  // Do not call useAsyncData.reload() after a scan: it switches this entire
  // page into its loading branch, unmounting the scanner while it is paused.
  // The scanner already displays the confirmed attendance result, and CSV
  // exports read current data from Firestore when requested.
  const [confirmedCheckIns, setConfirmedCheckIns] = useState(new Set());
  const handleCheckInConfirmed = useCallback((confirmation) => {
    if (!confirmation?.registrationId) return;
    console.info("[AdminRegistrations] Attendance confirmed; keeping the scanner mounted.");
    if (!confirmation.alreadyCheckedIn) {
      setConfirmedCheckIns((ids) => ids.has(confirmation.registrationId) ? ids : new Set([...ids, confirmation.registrationId]));
    }
    const applyAttendance = (registration) => registration.id === confirmation.registrationId
      ? { ...registration, attendanceStatus: "PRESENT", checkedInAt: registration.checkedInAt || new Date() }
      : registration;
    setExtra((current) => ({ ...current, items: current.items.map(applyAttendance) }));
  }, []);

  const loaded = useMemo(() => {
    if (!data) return [];
    return [...data.first.items, ...extra.items].map((registration) => (
      confirmedCheckIns.has(registration.id)
        ? { ...registration, attendanceStatus: "PRESENT", checkedInAt: registration.checkedInAt || new Date() }
        : registration
    ));
  }, [data, extra.items, confirmedCheckIns]);
  const cursor = extra.cursor ?? data?.first.cursor ?? null;
  const hasMore = extra.hasMore ?? data?.first.hasMore ?? false;
  const filtered = useMemo(() => filterRegistrations(loaded, filters), [loaded, filters]);
  const { columns } = useMemo(() => (data ? buildResponseColumns(data.event, loaded) : { columns: [] }), [data, loaded]);

  const loadMore = async () => {
    setLoadingMore(true);
    setMoreError(null);
    try {
      const page = await listRegistrationsPage(eventId, { cursor });
      setExtra((e) => ({ items: [...e.items, ...page.items], cursor: page.cursor, hasMore: page.hasMore }));
    } catch (err) {
      setMoreError(friendlyMessage(err));
    } finally {
      setLoadingMore(false);
    }
  };

  const exportCsv = async (kind) => {
    setExporting(true);
    setExportError(null);
    try {
      const all = await listAllRegistrations(eventId);
      const csv = kind === "attendance" ? buildAttendanceCsv(data.event, all) : buildRegistrationsCsv(data.event, all);
      const blob = new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${eventId}-${kind}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      setExportError(normalizeError(err).message);
    } finally {
      setExporting(false);
    }
  };

  if (loading) return <LoadingState label="Loading registrations…" />;
  if (error) return <ErrorState error={error} title="We couldn't load registrations" onRetry={reload} />;
  if (!data) {
    return <ErrorState title="Event not found" error={{ message: "This event doesn't exist." }}><Link to={paths.adminList()} className={commonStyles.btnOutline}>Back to events</Link></ErrorState>;
  }

  if (data.blocked) {
    return (
      <>
        <Link to={paths.adminEdit(eventId)} className={styles.breadcrumb}><ArrowLeft size={16} aria-hidden="true" /> Back to event</Link>
        <Alert tone="info" title="Registrations are not managed here">
          This event uses an external registration link or does not accept registrations. Participant lists, exports, and attendance check-in are intentionally unavailable in Event Management.
        </Alert>
      </>
    );
  }

  const { event, total, members } = data;
  const checkedIn = Math.min(total, data.present + confirmedCheckIns.size);
  const yetToCheckIn = Math.max(total - checkedIn, 0);
  const attendanceRate = total ? Math.round((checkedIn / total) * 100) : 0;
  const isFiltering = filters.search || filters.participantType;

  return (
    <>
      <Link to={paths.adminEdit(eventId)} className={styles.breadcrumb}><ArrowLeft size={16} aria-hidden="true" /> Back to event</Link>
      <div className={styles.toolbar}>
        <div>
          <h1 className={styles.heading}>{event.title}</h1>
          <div style={{ marginTop: "0.4rem" }}><EventStatusBadge status={event.status} /></div>
        </div>
        <button type="button" className={commonStyles.btn} onClick={() => exportCsv("registrations")} disabled={exporting || total === 0} aria-busy={exporting}>
          {exporting ? (<><InlineSpinner /> Preparing export…</>) : (<><Download size={16} aria-hidden="true" /> Export CSV</>)}
        </button>
      </div>
      {exportError && <div style={{ marginBottom: "1rem" }}><Alert tone="danger" title="Export failed">{exportError}</Alert></div>}

      <div className={styles.stats}>
        <div className={`${commonStyles.card} ${styles.stat}`}><div className={styles.statValue}>{total}</div><div className={styles.statLabel}>Registered</div></div>
        <div className={`${commonStyles.card} ${styles.stat}`}><div className={styles.statValue}>{members}</div><div className={styles.statLabel}>PES members</div></div>
        <div className={`${commonStyles.card} ${styles.stat}`}><div className={styles.statValue}>{Math.max(total - members, 0)}</div><div className={styles.statLabel}>External</div></div>
      </div>

      <section className={`${commonStyles.card} ${styles.attendanceOverview}`} aria-label="Attendance overview">
        <div className={styles.stats}>
          <div className={styles.stat}><div className={styles.statValue}>{total}</div><div className={styles.statLabel}>Total registrations</div></div>
          <div className={styles.stat}><div className={styles.statValue}>{checkedIn}</div><div className={styles.statLabel}>Checked in</div></div>
          <div className={styles.stat}><div className={styles.statValue}>{yetToCheckIn}</div><div className={styles.statLabel}>Yet to check in</div></div>
          <div className={styles.stat}><div className={styles.statValue}>{attendanceRate}%</div><div className={styles.statLabel}>Attendance rate</div></div>
        </div>
        <div className={styles.attendanceProgress} aria-label={`${checkedIn} of ${total} participants checked in`}>
          <div className={styles.attendanceProgressLabel}><span>Attendance progress</span><span>{checkedIn} / {total} participants checked in</span></div>
          <div className={styles.attendanceTrack}><div className={styles.attendanceFill} style={{ width: `${attendanceRate}%` }} /></div>
        </div>
      </section>

      <AttendanceScanner eventId={eventId} onCheckedIn={handleCheckInConfirmed} />
      <ManualAttendanceCheckIn eventId={eventId} onCheckedIn={handleCheckInConfirmed} />

      <div className={styles.toolbar} style={{ marginBottom: "1rem" }}>
        <div>
          <h2 className={commonStyles.cardTitle}>Attendance export</h2>
          <p className={commonStyles.cardSubtle}>Download check-in status separately from the full registration export.</p>
        </div>
        <button type="button" className={commonStyles.btnOutline} onClick={() => exportCsv("attendance")} disabled={exporting || total === 0} aria-busy={exporting}>
          <Download size={16} aria-hidden="true" /> Export attendance CSV
        </button>
      </div>

      {total === 0 ? (
        <div className={commonStyles.emptyState}><p>No registrations yet.</p></div>
      ) : (
        <section className={commonStyles.card} aria-label="Registrations">
          <RegistrationFilters filters={filters} onChange={setFilters} onReset={() => setFilters(DEFAULT_FILTERS)} />
          {filtered.length === 0 ? (
            <div className={commonStyles.emptyState}><p>No loaded registrations match these filters.</p></div>
          ) : (
            <RegistrationTable registrations={filtered} columns={columns} onSelect={setSelected} />
          )}
          <div className={styles.pager}>
            <span role="status">
              Showing {filtered.length}{isFiltering ? " matching" : ""} of {loaded.length} loaded ({total} total)
            </span>
            {hasMore && (
              <button type="button" className={commonStyles.btnOutline} onClick={loadMore} disabled={loadingMore}>
                {loadingMore ? (<><InlineSpinner /> Loading registrations…</>) : "Load more"}
              </button>
            )}
          </div>
          {isFiltering && hasMore && <p className={commonStyles.cardSubtle} style={{ marginTop: "0.5rem" }}>Search and filters apply to loaded registrations only. Load more to include the rest.</p>}
          {moreError && <div style={{ marginTop: "0.75rem" }}><Alert tone="danger">{moreError}</Alert></div>}
        </section>
      )}

      {selected && <RegistrationDetailsDialog registration={selected} columns={columns} onClose={() => setSelected(null)} />}
    </>
  );
}

export default function AdminRegistrationsPage() {
  return (
    <><AdminHero title="Event Registrations" subtitle="View and manage event participants." /><AdminGuard><Registrations /></AdminGuard></>
  );
}
