import { AlertCircle } from "lucide-react";
import { LIMITS } from "../constants.js";
import styles from "../styles/Form.module.css";

/**
 * Renders ONE registration field from its definition. This is the only place
 * that maps a field `type` to an input control, so supporting a new type means
 * adding a case here (plus an entry in lib/fieldTypes.js).
 *
 * Accessibility: every control has a programmatic label (<label> or
 * <fieldset><legend>), required state, an `aria-describedby` that links the
 * description and error text, and `aria-invalid` when it has an error.
 */
export default function FormFieldRenderer({
  field,
  value,
  onChange,
  error,
  disabled = false,
  readOnly = false,
  idPrefix = "field",
}) {
  const id = `${idPrefix}-${field.fieldId}`;
  const descId = field.description ? `${id}-desc` : undefined;
  const errId = error ? `${id}-error` : undefined;
  const describedBy = [descId, errId].filter(Boolean).join(" ") || undefined;
  const rules = field.validation || {};
  const options = field.options || [];

  const labelContent = (
    <>
      {field.label}
      {field.required ? (
        <>
          <span className={styles.required} aria-hidden="true"> *</span>
          <span className="visually-hidden-text" style={visuallyHidden}> (required)</span>
        </>
      ) : (
        <span className={styles.optionalTag}>(optional)</span>
      )}
    </>
  );

  const description = field.description ? (
    <p id={descId} className={styles.description}>
      {field.description}
    </p>
  ) : null;

  const errorMessage = error ? (
    <p id={errId} className={styles.error}>
      <AlertCircle size={16} aria-hidden="true" style={{ flexShrink: 0, marginTop: 2 }} />
      <span>{error}</span>
    </p>
  ) : null;

  const common = {
    id,
    disabled,
    "aria-required": field.required || undefined,
    "aria-invalid": error ? true : undefined,
    "aria-describedby": describedBy,
  };
  const inputClass = `${styles.input} ${error ? styles.invalid : ""}`;

  if (field.type === "display") {
    return (
      <aside className={styles.displayField} aria-label={field.label}>
        <h3 className={styles.displayTitle}>{field.label}</h3>
        {field.description && <p className={styles.description}>{field.description}</p>}
        {field.imageUrl && <img className={styles.displayImage} src={field.imageUrl} alt="" />}
      </aside>
    );
  }

  /* ---- grouped controls use fieldset/legend ---- */
  if (field.type === "radio" || field.type === "checkbox" || field.type === "yesno") {
    const isCheckbox = field.type === "checkbox";
    const choices =
      field.type === "yesno"
        ? [
            { label: "Yes", value: true },
            { label: "No", value: false },
          ]
        : options.map((o) => ({ label: o, value: o }));
    const selected = isCheckbox ? (Array.isArray(value) ? value : []) : value;

    return (
      <fieldset
        className={styles.group}
        aria-required={field.required || undefined}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        disabled={disabled}
      >
        <legend className={styles.legend}>{labelContent}</legend>
        {description}
        <div className={field.type === "yesno" ? styles.choicesInline : styles.choices}>
          {choices.map((choice, i) => {
            const choiceId = `${id}-${i}`;
            const checked = isCheckbox ? selected.includes(choice.value) : selected === choice.value;
            return (
              <label key={choiceId} className={styles.choice} htmlFor={choiceId}>
                <input
                  id={choiceId}
                  type={isCheckbox ? "checkbox" : "radio"}
                  name={id}
                  checked={checked}
                  onChange={() => {
                    if (isCheckbox) {
                      onChange(checked ? selected.filter((v) => v !== choice.value) : [...selected, choice.value]);
                    } else {
                      onChange(choice.value);
                    }
                  }}
                  disabled={disabled}
                />
                <span>{choice.label}</span>
              </label>
            );
          })}
        </div>
        {isCheckbox && (rules.min != null || rules.max != null) && (
          <p className={styles.hint}>
            {rules.min != null && rules.max != null
              ? `Select ${rules.min}–${rules.max}.`
              : rules.min != null
                ? `Select at least ${rules.min}.`
                : `Select up to ${rules.max}.`}
          </p>
        )}
        {errorMessage}
      </fieldset>
    );
  }

  /* ---- single controls use <label for> ---- */
  let control;
  switch (field.type) {
    case "image":
      control = (
        <>
          <input {...common} className={inputClass} type="file" accept="image/png,image/jpeg,image/webp" onChange={(e) => onChange(e.target.files?.[0] || null)} />
          {value && <p className={styles.hint}>{value.name || "Image ready to upload"}</p>}
          <p className={styles.hint}>PNG, JPEG, or WebP; maximum 5 MB.</p>
        </>
      );
      break;
    case "textarea": {
      const max = Math.min(rules.maxLength || LIMITS.TEXTAREA_HARD_MAX, LIMITS.TEXTAREA_HARD_MAX);
      control = (
        <>
          <textarea
            {...common}
            className={`${styles.textarea} ${error ? styles.invalid : ""}`}
            value={value ?? ""}
            placeholder={field.placeholder || undefined}
            maxLength={max}
            readOnly={readOnly}
            onChange={(e) => onChange(e.target.value)}
          />
          {rules.maxLength ? (
            <p className={styles.hint} aria-hidden="true">
              {(value ?? "").length}/{max}
            </p>
          ) : null}
        </>
      );
      break;
    }
    case "select":
      control = (
        <select
          {...common}
          className={`${styles.select} ${error ? styles.invalid : ""}`}
          value={value ?? ""}
          onChange={(e) => onChange(e.target.value)}
        >
          <option value="">Select…</option>
          {options.map((o) => (
            <option key={o} value={o}>
              {o}
            </option>
          ))}
        </select>
      );
      break;
    case "number":
      control = (
        <input
          {...common}
          className={inputClass}
          type="number"
          inputMode={rules.integer ? "numeric" : "decimal"}
          step={rules.integer ? 1 : "any"}
          min={rules.min ?? undefined}
          max={rules.max ?? undefined}
          value={value ?? ""}
          placeholder={field.placeholder || undefined}
          readOnly={readOnly}
          onChange={(e) => onChange(e.target.value)}
        />
      );
      break;
    case "date":
    case "time":
      control = (
        <input
          {...common}
          className={inputClass}
          type={field.type}
          min={rules.min || undefined}
          max={rules.max || undefined}
          value={value ?? ""}
          readOnly={readOnly}
          onChange={(e) => onChange(e.target.value)}
        />
      );
      break;
    default: {
      const htmlType = { email: "email", phone: "tel", url: "url" }[field.type] || "text";
      const autoComplete = { email: "email", phone: "tel" }[field.type];
      const max = Math.min(rules.maxLength || LIMITS.TEXT_HARD_MAX, LIMITS.TEXT_HARD_MAX);
      control = (
        <input
          {...common}
          className={inputClass}
          type={htmlType}
          autoComplete={field.profileKey === "name" ? "name" : autoComplete}
          value={value ?? ""}
          placeholder={field.placeholder || undefined}
          maxLength={max}
          readOnly={readOnly}
          onChange={(e) => onChange(e.target.value)}
        />
      );
    }
  }

  return (
    <div className={styles.field}>
      <label className={styles.label} htmlFor={id}>
        {labelContent}
      </label>
      {description}
      {control}
      {errorMessage}
    </div>
  );
}

const visuallyHidden = {
  position: "absolute",
  width: 1,
  height: 1,
  margin: -1,
  padding: 0,
  overflow: "hidden",
  clip: "rect(0,0,0,0)",
  whiteSpace: "nowrap",
  border: 0,
};
