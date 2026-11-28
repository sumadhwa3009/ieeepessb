import { Plus, Trash2 } from "lucide-react";
import { LIMITS } from "../constants.js";
import { calculatePayment } from "../lib/participation.js";
import FormFieldRenderer from "./FormFieldRenderer.jsx";
import FieldError from "./FieldError.jsx";
import commonStyles from "../styles/Common.module.css";
import styles from "../styles/Form.module.css";

const emptyMember = (fields) => ({
  values: Object.fromEntries(fields.map((field) => [field.fieldId, field.type === "checkbox" ? [] : field.type === "yesno" ? null : ""])),
  ieeeMember: false,
  ieeeMembershipId: "",
});

export default function TeamRegistrationForm({ event, profileFields, team, errors = {}, lockedKeys = new Set(), onChange }) {
  const max = Math.min(Math.max(1, Number(event.maxTeamMembers || 1)), LIMITS.TEAM_MAX_MEMBERS);
  const payment = calculatePayment(event.payment, team.members);
  const updateMember = (index, patch) => onChange({ ...team, members: team.members.map((member, i) => i === index ? { ...member, ...patch } : member) });

  return (
    <div className={styles.form}>
      <div className={styles.field}>
        <label className={styles.label} htmlFor="team-name">Team name <span className={styles.required}>*</span></label>
        <input id="team-name" className={`${styles.input} ${errors.teamName ? styles.invalid : ""}`} value={team.name} maxLength={100} onChange={(e) => onChange({ ...team, name: e.target.value })} />
        <FieldError id="team-name-error" message={errors.teamName} />
      </div>

      {team.members.map((member, index) => (
        <section key={index} className={styles.displayField} aria-labelledby={`member-${index}-title`}>
          <div className={styles.formActions} style={{ marginTop: 0 }}>
            <h3 id={`member-${index}-title`} className={styles.displayTitle}>{index === 0 ? "Team leader" : `Member ${index + 1}`}</h3>
            {index > 0 && <button type="button" className={commonStyles.btnGhost} onClick={() => onChange({ ...team, members: team.members.filter((_, i) => i !== index) })}><Trash2 size={16} /> Remove</button>}
          </div>
          <div className={styles.fieldGrid}>
            {profileFields.map((field) => {
              const error = errors[`member.${index}.${field.fieldId}`];
              return <FormFieldRenderer key={field.fieldId} field={field} value={member.values[field.fieldId]} error={error} idPrefix={`member-${index}`} readOnly={index === 0 && lockedKeys.has(field.profileKey)} onChange={(value) => updateMember(index, { values: { ...member.values, [field.fieldId]: value } })} />;
            })}
          </div>
          {event.payment?.enabled && (
            <div className={styles.fieldGrid} style={{ marginTop: "1rem" }}>
              <fieldset className={styles.group}>
                <legend className={styles.legend}>IEEE membership</legend>
                <div className={styles.choicesInline}>
                  <label className={styles.choice}><input type="radio" name={`ieee-${index}`} checked={member.ieeeMember} onChange={() => updateMember(index, { ieeeMember: true })} /> IEEE member</label>
                  <label className={styles.choice}><input type="radio" name={`ieee-${index}`} checked={!member.ieeeMember} onChange={() => updateMember(index, { ieeeMember: false, ieeeMembershipId: "" })} /> Not an IEEE member</label>
                </div>
              </fieldset>
              {member.ieeeMember && <div className={styles.field}>
                <label className={styles.label} htmlFor={`ieee-id-${index}`}>IEEE Membership ID <span className={styles.required}>*</span></label>
                <input id={`ieee-id-${index}`} className={`${styles.input} ${errors[`member.${index}.ieeeMembershipId`] ? styles.invalid : ""}`} value={member.ieeeMembershipId} maxLength={80} onChange={(e) => updateMember(index, { ieeeMembershipId: e.target.value })} />
                <FieldError message={errors[`member.${index}.ieeeMembershipId`]} />
              </div>}
            </div>
          )}
        </section>
      ))}

      {team.members.length < max && <button type="button" className={commonStyles.btnOutline} onClick={() => onChange({ ...team, members: [...team.members, emptyMember(profileFields)] })}><Plus size={16} /> Add member</button>}
      {errors.teamMembers && <FieldError message={errors.teamMembers} />}
      {payment && <aside className={styles.displayField}><h3 className={styles.displayTitle}>Amount to pay</h3><p style={{ margin: 0 }}>₹{payment.total.toFixed(2)} for {team.members.length} member{team.members.length === 1 ? "" : "s"}. Payment is collected separately.</p></aside>}
    </div>
  );
}
