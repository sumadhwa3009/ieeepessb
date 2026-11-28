import { isCustomField, isProfileField, isWideField, sortFields } from "../lib/fields.js";
import { isEmptyValue } from "../lib/fieldTypes.js";
import commonStyles from "../styles/Common.module.css";
import styles from "../styles/Form.module.css";
import FormFieldRenderer from "./FormFieldRenderer.jsx";
import ParticipantDetails from "./ParticipantDetails.jsx";

/**
 * Renders an event's registration form from its field definitions.
 *
 * Profile fields whose value is already known and trusted (`lockedKeys`) are shown
 * once, read-only, instead of being asked again. Everything else is an input.
 */
export default function DynamicForm({ fields, values, errors = {}, onChange, onFieldBlur, lockedKeys = new Set(), disabled = false }) {
  const ordered = sortFields(fields);
  const lockedProfile = ordered.filter(
    (f) => isProfileField(f) && lockedKeys.has(f.profileKey) && !isEmptyValue(values[f.fieldId])
  );
  const lockedIds = new Set(lockedProfile.map((f) => f.fieldId));
  const editableProfile = ordered.filter((f) => isProfileField(f) && !lockedIds.has(f.fieldId));
  const custom = ordered.filter(isCustomField);

  const renderGrid = (list) => (
    <div className={styles.fieldGrid}>
      {list.map((field) => (
        <div
          key={field.fieldId}
          className={isWideField(field) ? styles.fieldFull : undefined}
          onBlur={(e) => {
            // Validate only when focus leaves the whole field (not between radio/checkbox options).
            if (!e.currentTarget.contains(e.relatedTarget)) onFieldBlur?.(field.fieldId);
          }}
        >
          <FormFieldRenderer
            field={field}
            value={values[field.fieldId]}
            error={errors[field.fieldId]}
            disabled={disabled}
            onChange={(v) => onChange(field.fieldId, v)}
          />
        </div>
      ))}
    </div>
  );

  return (
    <div className={styles.form}>
      <p className={styles.hint}>
        <span className={styles.required} aria-hidden="true">*</span> Required field
      </p>

      {(lockedProfile.length > 0 || editableProfile.length > 0) && (
        <section aria-labelledby="form-section-details">
          <h2 id="form-section-details" className={commonStyles.cardTitle}>
            Your details
          </h2>
          {lockedProfile.length > 0 && (
            <div style={{ marginBottom: editableProfile.length ? "1.5rem" : 0 }}>
              <ParticipantDetails
                items={lockedProfile.map((f) => ({ key: f.fieldId, label: f.label, value: String(values[f.fieldId] ?? "") }))}
                note="Pulled from your PES member profile / signed-in account."
              />
            </div>
          )}
          {editableProfile.length > 0 && renderGrid(editableProfile)}
        </section>
      )}

      {custom.length > 0 && (
        <section aria-labelledby="form-section-event">
          <h2 id="form-section-event" className={commonStyles.cardTitle}>
            Event details
          </h2>
          {renderGrid(custom)}
        </section>
      )}
    </div>
  );
}
