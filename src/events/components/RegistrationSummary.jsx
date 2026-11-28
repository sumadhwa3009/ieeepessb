import { isProfileField, sortFields } from "../lib/fields.js";
import { isEmptyValue } from "../lib/fieldTypes.js";
import { getFieldType } from "../lib/fieldTypes.js";
import formStyles from "../styles/Form.module.css";
import styles from "../styles/Public.module.css";

function display(field, value) {
  const type = getFieldType(field.type);
  if (isEmptyValue(value)) return "—";
  return type ? type.format(value, field) : String(value);
}

/**
 * Read-only recap of what will be (or was) submitted.
 * Works with form values (review step) — profile + custom keyed by fieldId.
 */
export default function RegistrationSummary({ fields, values, team = null, payment = null }) {
  const ordered = sortFields(fields);
  const profile = ordered.filter(isProfileField);
  const custom = ordered.filter((f) => !isProfileField(f));
  return (
    <div>
      <section className={styles.reviewSection}>
        <h3 className={styles.reviewHeading}>Participant</h3>
        <dl className={formStyles.detailsList}>
          {profile.map((f) => (
            <div key={f.fieldId} className={formStyles.detailsItem}>
              <dt>{f.label}</dt>
              <dd>{display(f, values[f.fieldId])}</dd>
            </div>
          ))}
        </dl>
      </section>
      {team && (
        <section className={styles.reviewSection}>
          <h3 className={styles.reviewHeading}>Team</h3>
          <dl className={formStyles.detailsList}>
            <div className={formStyles.detailsItem}><dt>Team name</dt><dd>{team.name}</dd></div>
            <div className={formStyles.detailsItem}><dt>Members</dt><dd>{team.members?.length || 0}</dd></div>
            {(team.members || []).map((member, index) => <div key={index} className={formStyles.detailsItem}><dt>{index === 0 ? "Team leader" : `Member ${index + 1}`}</dt><dd>{member.values?.name || "—"}{member.ieeeMember ? " · IEEE member" : ""}</dd></div>)}
            {payment && <div className={formStyles.detailsItem}><dt>Amount to pay</dt><dd>₹{payment.total.toFixed(2)} ({payment.currency})</dd></div>}
          </dl>
        </section>
      )}
      {custom.length > 0 && (
        <section className={styles.reviewSection}>
          <h3 className={styles.reviewHeading}>Event details</h3>
          <dl className={formStyles.detailsList}>
            {custom.map((f) => (
              <div key={f.fieldId} className={`${formStyles.detailsItem} ${f.type === "textarea" ? formStyles.detailsItemFull : ""}`}>
                <dt>{f.label}</dt>
                <dd style={{ whiteSpace: "pre-line" }}>{display(f, values[f.fieldId])}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}
    </div>
  );
}
