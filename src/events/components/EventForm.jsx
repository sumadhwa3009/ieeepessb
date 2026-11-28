import { LIMITS, PARTICIPATION_MODE, PARTICIPATION_MODE_LABELS, REGISTRATION_SOURCE } from "../constants.js";
import { applyTitleChange } from "../lib/eventForm.js";
import { slugify } from "../lib/ids.js";
import FieldError from "./FieldError.jsx";
import formStyles from "../styles/Form.module.css";

function Row({ id, label, required, hint, error, children }) {
  return (
    <div className={formStyles.field}>
      <label className={formStyles.label} htmlFor={id}>
        {label}
        {required ? <span className={formStyles.required} aria-hidden="true"> *</span> : <span className={formStyles.optionalTag}>(optional)</span>}
      </label>
      {hint && <p className={formStyles.description} id={`${id}-hint`}>{hint}</p>}
      {children}
      <FieldError id={`${id}-error`} message={error} />
    </div>
  );
}

/** Core event details. `form` holds string values; `isNew` unlocks the slug. */
export default function EventForm({ form, errors = {}, onChange, isNew, disabled, registrationCount = 0 }) {
  const set = (key) => (e) => onChange({ ...form, [key]: e.target.value });
  const cls = (k) => `${formStyles.input} ${errors[k] ? formStyles.invalid : ""}`;
  const aria = (k, hint) => ({
    disabled,
    "aria-invalid": errors[k] ? true : undefined,
    "aria-describedby": [hint ? `ev-${k}-hint` : null, errors[k] ? `ev-${k}-error` : null].filter(Boolean).join(" ") || undefined,
  });
  const setPayment = (key, value) => onChange({ ...form, payment: { ...form.payment, [key]: value } });
  const setRegistration = (patch) => onChange({ ...form, registration: { ...form.registration, ...patch } });

  return (
    <div className={formStyles.form}>
      <div className={formStyles.fieldGrid}>
        <div className={formStyles.fieldFull}>
          <Row id="ev-title" label="Event title" required error={errors.title}>
            <input id="ev-title" className={cls("title")} value={form.title} maxLength={LIMITS.TITLE_MAX} onChange={(e) => onChange(applyTitleChange(form, e.target.value))} {...aria("title")} />
          </Row>
        </div>
        <div className={formStyles.fieldFull}>
          <Row id="ev-slug" label="URL slug" required={isNew} error={errors.slug}
            hint={isNew ? "Becomes the event URL (/events/your-slug/register). It cannot be changed later." : "The slug is fixed after creation."}>
            <input id="ev-slug" className={cls("slug")} value={form.slug} readOnly={!isNew}
              onChange={(e) => onChange({ ...form, slug: slugify(e.target.value) || e.target.value.toLowerCase(), slugTouched: true })}
              {...aria("slug", true)} disabled={disabled || !isNew} />
          </Row>
        </div>
        <div className={formStyles.fieldFull}>
          <Row id="ev-short" label="Short description" error={errors.shortDescription} hint="Shown on cards and in search previews.">
            <input id="ev-short" className={cls("shortDescription")} value={form.shortDescription} maxLength={LIMITS.SHORT_DESC_MAX} onChange={set("shortDescription")} {...aria("shortDescription", true)} />
          </Row>
        </div>
        <div className={formStyles.fieldFull}>
          <Row id="ev-desc" label="Description" error={errors.description}>
            <textarea id="ev-desc" className={`${formStyles.textarea} ${errors.description ? formStyles.invalid : ""}`} rows={6} value={form.description} maxLength={LIMITS.DESC_MAX} onChange={set("description")} {...aria("description")} />
          </Row>
        </div>
        <div className={formStyles.fieldFull}>
          <Row id="ev-instr" label="Instructions for registered participants" error={errors.instructions} hint="Shown on the confirmation screen (what to bring, reporting time…).">
            <textarea id="ev-instr" className={`${formStyles.textarea} ${errors.instructions ? formStyles.invalid : ""}`} rows={3} value={form.instructions} maxLength={LIMITS.INSTRUCTIONS_MAX} onChange={set("instructions")} {...aria("instructions", true)} />
          </Row>
        </div>
        <Row id="ev-venue" label="Venue" required error={errors.venue}>
          <input id="ev-venue" className={cls("venue")} value={form.venue} maxLength={LIMITS.VENUE_MAX} onChange={set("venue")} {...aria("venue")} />
        </Row>
        <Row id="ev-banner" label="Banner image URL" error={errors.bannerUrl} hint="An https:// image link (e.g. Cloudinary).">
          <input id="ev-banner" type="url" className={cls("bannerUrl")} value={form.bannerUrl} onChange={set("bannerUrl")} {...aria("bannerUrl", true)} />
        </Row>
        <Row id="ev-start" label="Event starts" required error={errors.startDate}>
          <input id="ev-start" type="datetime-local" className={cls("startDate")} value={form.startDate} onChange={set("startDate")} {...aria("startDate")} />
        </Row>
        <Row id="ev-end" label="Event ends" required error={errors.endDate}>
          <input id="ev-end" type="datetime-local" className={cls("endDate")} value={form.endDate} onChange={set("endDate")} {...aria("endDate")} />
        </Row>
        <Row id="ev-opens" label="Registration opens at" error={errors.registrationOpensAt} hint="Leave empty to open as soon as you click “Open registration”.">
          <input id="ev-opens" type="datetime-local" className={cls("registrationOpensAt")} value={form.registrationOpensAt} onChange={set("registrationOpensAt")} {...aria("registrationOpensAt", true)} />
        </Row>
        <Row id="ev-deadline" label="Registration deadline" required error={errors.registrationDeadline} hint="Enforced by the database: no registration is accepted after this time.">
          <input id="ev-deadline" type="datetime-local" className={cls("registrationDeadline")} value={form.registrationDeadline} onChange={set("registrationDeadline")} {...aria("registrationDeadline", true)} />
        </Row>
      </div>

      <fieldset className={formStyles.group} disabled={disabled || registrationCount > 0}>
        <legend className={formStyles.legend}>Registration</legend>
        <label className={formStyles.toggleRow}>
          <input type="checkbox" checked={!!form.registration?.enabled} onChange={(e) => setRegistration({ enabled: e.target.checked })} />
          This event is accepting registrations
        </label>
        {form.registration?.enabled && (
          <div className={formStyles.form} style={{ marginTop: "1rem" }}>
            <div className={formStyles.choicesInline}>
              <label className={formStyles.choice}>
                <input type="radio" name="registration-source" checked={form.registration.source === REGISTRATION_SOURCE.INTERNAL} onChange={() => setRegistration({ source: REGISTRATION_SOURCE.INTERNAL, externalUrl: "" })} />
                Use this website&rsquo;s registration form
              </label>
              <label className={formStyles.choice}>
                <input type="radio" name="registration-source" checked={form.registration.source === REGISTRATION_SOURCE.EXTERNAL} onChange={() => setRegistration({ source: REGISTRATION_SOURCE.EXTERNAL })} />
                Use an external registration link
              </label>
            </div>
            {form.registration.source === REGISTRATION_SOURCE.EXTERNAL && (
              <Row id="ev-external-registration" label="External registration URL" required error={errors.externalRegistrationUrl} hint="Participants will be sent here. Registrations and attendance cannot be managed in this website.">
                <input id="ev-external-registration" type="url" className={cls("externalRegistrationUrl")} value={form.registration.externalUrl} onChange={(e) => setRegistration({ externalUrl: e.target.value })} {...aria("externalRegistrationUrl", true)} />
              </Row>
            )}
          </div>
        )}
      </fieldset>
      {registrationCount > 0 && <p className={formStyles.hint}>The registration source is locked after inbuilt registrations exist.</p>}

      <fieldset className={formStyles.group} disabled={disabled}>
        <legend className={formStyles.legend}>Registration type</legend>
        <div className={formStyles.choices}>
          {Object.values(PARTICIPATION_MODE).map((value) => (
            <label key={value} className={formStyles.choice}>
              <input type="radio" name="participationMode" disabled={registrationCount > 0} checked={form.participationMode === value} onChange={() => onChange({ ...form, participationMode: value, maxTeamMembers: value === PARTICIPATION_MODE.TEAM ? Math.max(2, Number(form.maxTeamMembers || 2)) : 1 })} />
              <span>{PARTICIPATION_MODE_LABELS[value]}</span>
            </label>
          ))}
        </div>
      </fieldset>
      {form.participationMode === PARTICIPATION_MODE.TEAM && (
        <Row id="ev-team-max" label="Maximum members per team" required error={errors.maxTeamMembers} hint="Includes the team leader. This cannot safely be changed after registrations begin.">
          <input id="ev-team-max" type="number" min="2" max={LIMITS.TEAM_MAX_MEMBERS} className={cls("maxTeamMembers")} value={form.maxTeamMembers} onChange={set("maxTeamMembers")} {...aria("maxTeamMembers", true)} disabled={disabled || registrationCount > 0} />
        </Row>
      )}
      {registrationCount > 0 && <p className={formStyles.hint}>Registration type and team size are locked after registrations begin.</p>}
      <fieldset className={formStyles.group} disabled={disabled}>
        <legend className={formStyles.legend}>Payment information</legend>
        <label className={formStyles.toggleRow}>
          <input type="checkbox" checked={!!form.payment?.enabled} onChange={(e) => setPayment("enabled", e.target.checked)} />
          Show an amount to pay (payment is collected outside this website)
        </label>
        {form.payment?.enabled && (
          <div className={formStyles.fieldGrid} style={{ marginTop: "1rem" }}>
            <Row id="ev-ieee-fee" label="IEEE member amount (₹)" required error={errors.ieeeMemberFee}>
              <input id="ev-ieee-fee" type="number" min="0" step="0.01" className={cls("ieeeMemberFee")} value={form.payment.ieeeMemberFee} onChange={(e) => setPayment("ieeeMemberFee", e.target.value)} {...aria("ieeeMemberFee")} />
            </Row>
            <Row id="ev-non-ieee-fee" label="Non-IEEE member amount (₹)" required error={errors.nonMemberFee}>
              <input id="ev-non-ieee-fee" type="number" min="0" step="0.01" className={cls("nonMemberFee")} value={form.payment.nonMemberFee} onChange={(e) => setPayment("nonMemberFee", e.target.value)} {...aria("nonMemberFee")} />
            </Row>
          </div>
        )}
      </fieldset>
    </div>
  );
}
