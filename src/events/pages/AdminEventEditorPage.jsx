import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Users } from "lucide-react";
import { useAsyncData } from "../hooks/useAsyncData.js";
import {
  createEvent,
  getEventForAdmin,
  transitionEvent,
  updateEvent,
} from "../services/eventAdminService.js";
import { countRegistrations } from "../services/eventRegistrationService.js";
import { useEventAuth } from "../hooks/AuthContext.jsx";
import { ERROR_CODES, normalizeError } from "../lib/errors.js";
import { emptyEventForm, eventToForm, formToEventInput } from "../lib/eventForm.js";
import { validateEventInput, validateFieldList } from "../lib/validation.js";
import { paths } from "../config.js";
import { usesInternalRegistration } from "../lib/lifecycle.js";
import AdminGuard from "../components/AdminGuard.jsx";
import AdminHero from "../components/AdminHero.jsx";
import Alert from "../components/Alert.jsx";
import ErrorState from "../components/ErrorState.jsx";
import EventForm from "../components/EventForm.jsx";
import LifecyclePanel from "../components/LifecyclePanel.jsx";
import LoadingState, { InlineSpinner } from "../components/LoadingState.jsx";
import RegistrationFieldBuilder from "../components/RegistrationFieldBuilder.jsx";
import commonStyles from "../styles/Common.module.css";
import styles from "../styles/Admin.module.css";

const serialize = (form) => JSON.stringify({ ...form, slugTouched: undefined });

function Editor() {
  const { eventId } = useParams();
  const isNew = !eventId;
  const navigate = useNavigate();
  const { user } = useEventAuth();

  const load = useCallback(async () => {
    if (isNew) return null;
    const event = await getEventForAdmin(eventId);
    if (!event) return undefined;
    const count = usesInternalRegistration(event) ? await countRegistrations(eventId).catch(() => 0) : 0;
    return { event, count };
  }, [eventId, isNew]);
  const { data, loading, error, reload } = useAsyncData(load);

  const [form, setForm] = useState(() => emptyEventForm());
  const [baseline, setBaseline] = useState(() => serialize(emptyEventForm()));
  const [errors, setErrors] = useState({});
  const [fieldErrors, setFieldErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState(null);
  const [savedNotice, setSavedNotice] = useState(false);
  const summaryRef = useRef(null);

  // Populate the form when an existing event loads (or after a transition refresh).
  useEffect(() => {
    if (data?.event) {
      const f = eventToForm(data.event);
      setForm(f);
      setBaseline(serialize(f));
    }
  }, [data]);

  const dirty = useMemo(() => serialize(form) !== baseline, [form, baseline]);

  useEffect(() => {
    if (!dirty) return undefined;
    const handler = (e) => { e.preventDefault(); e.returnValue = ""; };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [dirty]);

  const lockedFieldIds = useMemo(() => new Set((data?.event?.registrationFields || []).map((f) => f.fieldId)), [data]);

  const save = async () => {
    setSavedNotice(false);
    setSaveError(null);
    const input = formToEventInput(form);
    const found = validateEventInput(input, { isNew });
    setErrors(found);
    setFieldErrors(validateFieldList(form.registrationFields));
    if (Object.keys(found).length) {
      setSaveError("Please fix the highlighted fields.");
      setTimeout(() => summaryRef.current?.focus(), 0);
      return;
    }
    setSaving(true);
    try {
      if (isNew) {
        const id = await createEvent(input, user);
        navigate(paths.adminEdit(id), { replace: true });
      } else {
        await updateEvent(eventId, input);
        setBaseline(serialize(form));
        setSavedNotice(true);
        reload();
      }
    } catch (err) {
      const e = normalizeError(err);
      if (e.details?.errors) setErrors(e.details.errors);
      setSaveError(e.message);
      setTimeout(() => summaryRef.current?.focus(), 0);
    } finally {
      setSaving(false);
    }
  };

  const onTransition = async (to) => {
    await transitionEvent(eventId, to);
    await reload();
  };

  if (!isNew && loading && !data) return <LoadingState label="Loading event…" />;
  if (error && error.code !== ERROR_CODES.NOT_FOUND) return <ErrorState error={error} title="We couldn't load this event" onRetry={reload} />;
  if (!isNew && data === undefined && !loading) {
    return <ErrorState title="Event not found" error={{ message: "This event doesn't exist." }}><Link to={paths.adminList()} className={commonStyles.btnOutline}>Back to events</Link></ErrorState>;
  }

  const event = data?.event;
  const listError = errors.registrationFields && !Object.keys(fieldErrors.byIndex || {}).length ? errors.registrationFields : fieldErrors.list;

  return (
    <>
      <Link to={paths.adminList()} className={styles.breadcrumb}><ArrowLeft size={16} aria-hidden="true" /> All events</Link>
      <div className={styles.toolbar}>
        <h1 className={styles.heading}>{isNew ? "Create event" : event?.title || "Edit event"}</h1>
        <div className={styles.toolbarGroup}>
          {!isNew && event && usesInternalRegistration(event) && <Link to={paths.adminRegistrations(eventId)} className={commonStyles.btnOutline}><Users size={16} aria-hidden="true" /> Registrations ({data?.count ?? 0})</Link>}
          <button type="button" className={commonStyles.btn} onClick={save} disabled={saving || (!isNew && !dirty)} aria-busy={saving}>
            {saving ? (<><InlineSpinner /> Saving event…</>) : isNew ? "Create draft" : "Save changes"}
          </button>
        </div>
      </div>

      <div ref={summaryRef} tabIndex={-1} style={{ outline: "none" }}>
        {saveError && <div style={{ marginBottom: "1rem" }}><Alert tone="danger" title="Not saved">{saveError}</Alert></div>}
        {savedNotice && !dirty && <div style={{ marginBottom: "1rem" }}><Alert tone="success">Changes saved.</Alert></div>}
        {isNew && <div style={{ marginBottom: "1rem" }}><Alert tone="info">New events are created as drafts. Publish and open registration from the event page after saving.</Alert></div>}
      </div>

      <div className={`${styles.editorGrid} ${isNew ? styles.editorGridCreate : ""}`}>
        <div className={styles.stack}>
          <section className={commonStyles.card} aria-labelledby="details-title">
            <h2 id="details-title" className={styles.panelTitle}>Event details</h2>
            <EventForm form={form} errors={errors} onChange={setForm} isNew={isNew} disabled={saving} registrationCount={data?.count || 0} />
          </section>
          {form.registration?.enabled && form.registration?.source === "INTERNAL" && (
            <section className={commonStyles.card} aria-labelledby="fields-title">
              <h2 id="fields-title" className={styles.panelTitle}>Registration fields</h2>
              <RegistrationFieldBuilder
                fields={form.registrationFields}
                onChange={(registrationFields) => setForm((f) => ({ ...f, registrationFields }))}
                listError={listError}
                errorsByIndex={fieldErrors.byIndex || {}}
                lockedFieldIds={lockedFieldIds}
                registrationCount={data?.count || 0}
                disabled={saving}
              />
            </section>
          )}
        </div>
        {!isNew && event && <LifecyclePanel event={event} dirty={dirty} onTransition={onTransition} />}
      </div>
    </>
  );
}

export default function AdminEventEditorPage() {
  const { eventId } = useParams();
  const isNew = !eventId;
  return (
    <><AdminHero title={isNew ? "Create Event" : "Edit Event"} subtitle={isNew ? "Configure event details and registration." : "Update event details and registration settings."} /><AdminGuard><Editor /></AdminGuard></>
  );
}
