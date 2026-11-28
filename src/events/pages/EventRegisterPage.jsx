import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { useEventAuth } from "../hooks/AuthContext.jsx";
import { useAsyncData } from "../hooks/useAsyncData.js";
import { useDocumentMeta } from "../hooks/useDocumentMeta.js";
import { useNow } from "../hooks/useNow.js";
import { getEventBySlug } from "../services/eventService.js";
import { getMyRegistration, submitRegistration } from "../services/eventRegistrationService.js";
import { uploadRegistrationImages } from "../services/registrationUploadService.js";
import { resolveParticipant } from "../services/memberProfileService.js";
import { ERROR_CODES, normalizeError } from "../lib/errors.js";
import { sortFields, teamMemberProfileFields } from "../lib/fields.js";
import { REG_STATE, getRegistrationState } from "../lib/lifecycle.js";
import { validateForm, validateFieldValue } from "../lib/validation.js";
import { calculatePayment, isTeamEvent, validateTeam } from "../lib/participation.js";
import { registrationConfig, usesInternalRegistration } from "../lib/lifecycle.js";
import { paths } from "../config.js";
import Alert from "../components/Alert.jsx";
import DynamicForm from "../components/DynamicForm.jsx";
import { buildInitialValues } from "../lib/fields.js";
import ErrorState from "../components/ErrorState.jsx";
import FieldError from "../components/FieldError.jsx";
import IdentityPanel from "../components/IdentityPanel.jsx";
import LoadingState, { InlineSpinner } from "../components/LoadingState.jsx";
import RegistrationSummary from "../components/RegistrationSummary.jsx";
import TeamRegistrationForm from "../components/TeamRegistrationForm.jsx";
import { EventFacts } from "../components/EventDetails.jsx";
import { RegistrationStateBadge } from "../components/StatusBadges.jsx";
import commonStyles from "../styles/Common.module.css";
import formStyles from "../styles/Form.module.css";

const STEPS = [
  { id: "identify", label: "Sign in" },
  { id: "form", label: "Your details" },
  { id: "review", label: "Review & confirm" },
];

function focusFirstError(errors, fields) {
  const first = sortFields(fields).find((f) => errors[f.fieldId]);
  if (!first) return;
  const el = document.getElementById(`field-${first.fieldId}`) || document.getElementById(`field-${first.fieldId}-0`);
  el?.focus();
}

export default function EventRegisterPage() {
  const { eventSlug } = useParams();
  const navigate = useNavigate();
  const now = useNow(15000);
  const { user, loading: authLoading, signIn, signOut, signingIn, error: authError } = useEventAuth();

  const loadEvent = useCallback(() => getEventBySlug(eventSlug), [eventSlug]);
  const { data: event, loading: eventLoading, error: eventError, reload: reloadEvent } = useAsyncData(loadEvent);

  // Who is this person? (PES member vs external) + do they already have a registration?
  const loadParticipant = useCallback(async () => {
    if (!user || !event) return null;
    const [participant, registration] = await Promise.all([resolveParticipant(user), getMyRegistration(event.id, user.uid)]);
    return { ...participant, registration };
  }, [user, event]);
  const { data: participant, loading: participantLoading, error: participantError, reload: reloadParticipant } =
    useAsyncData(loadParticipant, [user?.uid, event?.id]);

  const [step, setStep] = useState("form");
  const [values, setValues] = useState(null);
  const [team, setTeam] = useState(null);
  const [errors, setErrors] = useState({});
  const [attempted, setAttempted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(null);
  const submittingRef = useRef(false);
  const headingRef = useRef(null);

  useDocumentMeta({
    title: event ? `Register — ${event.title}` : "Register",
    description: event?.shortDescription,
    path: paths.register(eventSlug),
    noindex: true, // the registration form itself has no search value
  });

  // Initialise the form once we know the participant's profile.
  useEffect(() => {
    if (event && participant && values === null) {
      const profileFields = isTeamEvent(event)
        ? teamMemberProfileFields(event.registrationFields)
        : event.registrationFields.filter((field) => field.source === "profile");
      const responseFields = event.registrationFields.filter((field) => field.source !== "profile");
      setValues(buildInitialValues(isTeamEvent(event) ? responseFields : event.registrationFields, participant.profile));
      setTeam({
        name: "",
        members: [{ values: buildInitialValues(profileFields, participant.profile), ieeeMember: false, ieeeMembershipId: "" }],
      });
    }
  }, [event, participant, values]);

  // Reset form if a different account signs in.
  useEffect(() => {
    setValues(null);
    setTeam(null);
    setErrors({});
    setAttempted(false);
    setStep("form");
    setSubmitError(null);
  }, [user?.uid]);

  // Move focus to the step heading when the step changes (keyboard / screen-reader users).
  useEffect(() => {
    headingRef.current?.focus();
  }, [step]);

  const handleChange = (fieldId, value) => {
    setValues((v) => ({ ...v, [fieldId]: value }));
    if (errors[fieldId] || attempted) {
      const field = event.registrationFields.find((f) => f.fieldId === fieldId);
      const err = field ? validateFieldValue(field, value) : null;
      setErrors((e) => {
        const next = { ...e };
        if (err) next[fieldId] = err;
        else delete next[fieldId];
        return next;
      });
    }
  };

  const handleBlur = (fieldId) => {
    const field = event.registrationFields.find((f) => f.fieldId === fieldId);
    if (!field) return;
    const err = validateFieldValue(field, values[fieldId]);
    setErrors((e) => {
      const next = { ...e };
      if (err) next[fieldId] = err;
      else delete next[fieldId];
      return next;
    });
  };

  const goReview = (e) => {
    e.preventDefault();
    setAttempted(true);
    const formFields = isTeamEvent(event) ? event.registrationFields.filter((field) => field.source !== "profile") : event.registrationFields;
    const { errors: found, isValid } = validateForm(formFields, values);
    const teamResult = isTeamEvent(event)
      ? validateTeam(event, team, teamMemberProfileFields(event.registrationFields))
      : { errors: {}, isValid: true };
    if (!isTeamEvent(event) && event.payment?.enabled && team?.members?.[0]?.ieeeMember && !team.members[0].ieeeMembershipId.trim()) {
      teamResult.errors.ieeeMembershipId = "Enter the active IEEE Membership ID for this concession.";
      teamResult.isValid = false;
    }
    const allErrors = { ...found, ...teamResult.errors };
    setErrors(allErrors);
    if (!isValid || !teamResult.isValid) {
      setTimeout(() => focusFirstError(allErrors, event.registrationFields), 0);
      return;
    }
    setStep("review");
  };

  const confirm = async () => {
    if (submittingRef.current) return; // synchronous guard against double clicks
    submittingRef.current = true;
    setSubmitting(true);
    setSubmitError(null);
    try {
      const submittedValues = await uploadRegistrationImages({
        fields: event.registrationFields,
        values,
      });
      await submitRegistration({ event, user, participantType: participant.participantType, values: submittedValues, team });
      navigate(paths.success(event.id), { replace: true });
    } catch (err) {
      const e = normalizeError(err);
      if (e.code === ERROR_CODES.VALIDATION && e.details?.errors) {
        setErrors(e.details.errors);
        setStep("form");
        setTimeout(() => focusFirstError(e.details.errors, event.registrationFields), 0);
      } else {
        setSubmitError(e.message);
        if ([ERROR_CODES.DEADLINE_PASSED, ERROR_CODES.REGISTRATION_CLOSED, ERROR_CODES.NOT_ELIGIBLE].includes(e.code)) {
          reloadEvent(); // refresh the status panel so the UI reflects reality
        }
      }
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  /* --------------------------------- Render --------------------------------- */

  if (eventLoading || authLoading) {
    return <div className={commonStyles.page}><LoadingState label={eventLoading ? "Loading event…" : "Checking sign-in…"} /></div>;
  }
  if (eventError) {
    return <div className={commonStyles.pageNarrow}><ErrorState error={eventError} title="We couldn't load this event" onRetry={reloadEvent} /></div>;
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

  if (!usesInternalRegistration(event)) {
    const registration = registrationConfig(event);
    return (
      <div className={commonStyles.pageNarrow}>
        <ErrorState title="Registration is not managed here" error={{ message: registration.enabled ? "This event uses an external registration website." : "Registration is not available for this event." }}>
          {registration.externalUrl ? <a href={registration.externalUrl} target="_blank" rel="noopener noreferrer" className={commonStyles.btn}>Open registration website</a> : <Link to={paths.event(event.id)} className={commonStyles.btnOutline}>Back to event</Link>}
        </ErrorState>
      </div>
    );
  }

  const state = getRegistrationState(event, {
    now,
    registration: participant?.registration,
    participantType: participant?.participantType,
  });
  const currentStepIndex = !user ? 0 : STEPS.findIndex((s) => s.id === step);
  const canShowForm = user && participant && state.canRegister && values;
  // Closed / completed / not-yet-open events don't need a sign-in prompt.
  const showIdentity = ![
    REG_STATE.COMPLETED,
    REG_STATE.CLOSED,
    REG_STATE.DEADLINE_PASSED,
    REG_STATE.NOT_YET_OPEN,
    REG_STATE.UNAVAILABLE,
  ].includes(state.code);

  return (
    <div>
      <section className="hero small-hero">
        <div className="hero-content">
          <h1>Register</h1>
          <p>{event.title}</p>
        </div>
      </section>

      <div className={commonStyles.pageNarrow}>
        <Link to={paths.event(event.id)} className={commonStyles.linkBtn} style={{ display: "inline-flex", gap: "0.35rem", alignItems: "center", marginBottom: "1.25rem" }}>
          <ArrowLeft size={16} aria-hidden="true" /> Back to event details
        </Link>

        <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
          {/* ---- Event summary + live status ---- */}
          <section className={commonStyles.card} aria-label="Event summary">
            <div style={{ display: "flex", flexWrap: "wrap", gap: "0.75rem", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
              <h2 className={commonStyles.cardTitle} style={{ margin: 0 }}>{event.title}</h2>
              <RegistrationStateBadge state={state} />
            </div>
            <EventFacts event={event} />
            {state.code !== REG_STATE.OPEN && <Alert tone={state.tone === "success" ? "success" : state.tone === "warning" ? "warning" : "info"}>{state.message}</Alert>}
          </section>

          {/* ---- Step indicator (only while a registration is possible) ---- */}
          {state.canRegister ? (
            <ol className={formStyles.stepper} aria-label="Registration progress">
              {STEPS.map((s, i) => (
                <li
                  key={s.id}
                  className={`${formStyles.step} ${i === currentStepIndex ? formStyles.stepActive : i < currentStepIndex ? formStyles.stepDone : ""}`}
                  aria-current={i === currentStepIndex ? "step" : undefined}
                >
                  {i + 1}. {s.label}
                </li>
              ))}
            </ol>
          ) : null}

          {/* ---- Identity ---- */}
          {showIdentity && (
            <section className={commonStyles.card} aria-labelledby="identity-heading">
              <h2 id="identity-heading" className={commonStyles.cardTitle}>
                {user ? "Signed in" : "Sign in to register"}
              </h2>
              <IdentityPanel
                user={user}
                signingIn={signingIn}
                error={authError}
                onSignIn={signIn}
                onSignOut={signOut}
              />
            </section>
          )}

          {user && participantLoading && <LoadingState label="Loading participant…" />}
          {user && participantError && <ErrorState error={participantError} title="We couldn't load your profile" onRetry={reloadParticipant} />}

          {/* ---- Already registered ---- */}
          {state.code === REG_STATE.ALREADY_REGISTERED && (
            <section className={commonStyles.card}>
              <Alert tone="success" title="You're already registered">
                We have your registration for this event. You can only register once.
              </Alert>
              <div className={commonStyles.btnRow} style={{ marginTop: "1rem" }}>
                <Link to={paths.success(event.id)} className={commonStyles.btn}>View my registration</Link>
              </div>
            </section>
          )}

          {/* ---- Form step ---- */}
          {canShowForm && step === "form" && (
            <section className={commonStyles.card} aria-labelledby="form-heading">
              <h2 id="form-heading" ref={headingRef} tabIndex={-1} className={commonStyles.cardTitle}>
                Registration form
              </h2>
              {attempted && Object.keys(errors).length > 0 && (
                <div style={{ marginBottom: "1.25rem" }}>
                  <Alert tone="danger" title="Please fix the highlighted fields">
                    {Object.keys(errors).length} {Object.keys(errors).length === 1 ? "field needs" : "fields need"} attention before you can continue.
                  </Alert>
                </div>
              )}
              <form onSubmit={goReview} noValidate className={formStyles.form}>
                {isTeamEvent(event) ? (
                  <>
                    <TeamRegistrationForm event={event} profileFields={teamMemberProfileFields(event.registrationFields)} team={team} errors={errors} lockedKeys={participant.lockedKeys} onChange={setTeam} />
                    <DynamicForm fields={event.registrationFields.filter((field) => field.source !== "profile")} values={values} errors={errors} onChange={handleChange} onFieldBlur={handleBlur} />
                  </>
                ) : (
                  <>
                    <DynamicForm fields={event.registrationFields} values={values} errors={errors} lockedKeys={participant.lockedKeys} onChange={handleChange} onFieldBlur={handleBlur} />
                    {event.payment?.enabled && team && (
                      <section className={formStyles.displayField} aria-labelledby="payment-heading">
                        <h3 id="payment-heading" className={formStyles.displayTitle}>Payment information</h3>
                        <p className={formStyles.description}>Select your IEEE membership status to see the amount. Payment is collected separately.</p>
                        <div className={formStyles.choicesInline}>
                          <label className={formStyles.choice}><input type="radio" name="individual-ieee" checked={team.members[0].ieeeMember} onChange={() => setTeam({ ...team, members: [{ ...team.members[0], ieeeMember: true }] })} /> IEEE member</label>
                          <label className={formStyles.choice}><input type="radio" name="individual-ieee" checked={!team.members[0].ieeeMember} onChange={() => setTeam({ ...team, members: [{ ...team.members[0], ieeeMember: false, ieeeMembershipId: "" }] })} /> Not an IEEE member</label>
                        </div>
                        {team.members[0].ieeeMember && <div className={formStyles.field} style={{ marginTop: "1rem" }}><label className={formStyles.label} htmlFor="individual-ieee-id">IEEE Membership ID <span className={formStyles.required}>*</span></label><input id="individual-ieee-id" className={`${formStyles.input} ${errors.ieeeMembershipId ? formStyles.invalid : ""}`} value={team.members[0].ieeeMembershipId} onChange={(e) => setTeam({ ...team, members: [{ ...team.members[0], ieeeMembershipId: e.target.value }] })} /><FieldError message={errors.ieeeMembershipId} /></div>}
                        <p style={{ fontWeight: 700, margin: "1rem 0 0" }}>Amount to pay: ₹{calculatePayment(event.payment, team.members)?.total.toFixed(2)}</p>
                      </section>
                    )}
                  </>
                )}
                <div className={formStyles.formActions}>
                  <span />
                  <button type="submit" className={commonStyles.btn}>Review details</button>
                </div>
              </form>
            </section>
          )}

          {/* ---- Review step ---- */}
          {canShowForm && step === "review" && (
            <section className={commonStyles.card} aria-labelledby="review-heading">
              <h2 id="review-heading" ref={headingRef} tabIndex={-1} className={commonStyles.cardTitle}>
                Review your registration
              </h2>
              <RegistrationSummary fields={event.registrationFields} values={values} team={isTeamEvent(event) ? team : null} payment={calculatePayment(event.payment, team?.members)} />
              {submitError && <div style={{ marginTop: "1.25rem" }}><Alert tone="danger" title="Registration not completed">{submitError}</Alert></div>}
              <div className={formStyles.formActions} style={{ marginTop: "1.5rem" }}>
                <button type="button" className={commonStyles.btnOutline} onClick={() => setStep("form")} disabled={submitting}>
                  Edit details
                </button>
                <button type="button" className={commonStyles.btn} onClick={confirm} disabled={submitting} aria-busy={submitting}>
                  {submitting ? (<><InlineSpinner /> Submitting registration…</>) : "Confirm registration"}
                </button>
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
