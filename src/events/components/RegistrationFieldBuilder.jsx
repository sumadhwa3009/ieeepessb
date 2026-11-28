import { useState } from "react";
import { ArrowDown, ArrowUp, Pencil, Plus, Trash2 } from "lucide-react";
import { MANDATORY_PROFILE_KEYS, PROFILE_FIELDS } from "../constants.js";
import { createCustomField, createProfileField } from "../lib/fields.js";
import { FIELD_TYPE_LIST, getFieldType } from "../lib/fieldTypes.js";
import { normalizeFieldOrder } from "../lib/validation.js";
import Alert from "./Alert.jsx";
import RegistrationFieldEditor from "./RegistrationFieldEditor.jsx";
import commonStyles from "../styles/Common.module.css";
import formStyles from "../styles/Form.module.css";
import styles from "../styles/Admin.module.css";

/**
 * Visual editor for an event's registration fields. Array order == form order.
 * Reordering uses explicit up/down buttons (keyboard and screen-reader friendly).
 */
export default function RegistrationFieldBuilder({ fields, onChange, listError, errorsByIndex = {}, lockedFieldIds = new Set(), registrationCount = 0, disabled }) {
  const [editingIndex, setEditingIndex] = useState(null);
  const [newType, setNewType] = useState("text");
  const [newProfileKey, setNewProfileKey] = useState("");

  const update = (next) => onChange(normalizeFieldOrder(next));
  const move = (i, dir) => {
    const j = i + dir;
    if (j < 0 || j >= fields.length) return;
    const next = [...fields];
    [next[i], next[j]] = [next[j], next[i]];
    update(next);
  };
  const remove = (i) => update(fields.filter((_, k) => k !== i));

  const usedProfile = new Set(fields.filter((f) => f.source === "profile").map((f) => f.profileKey));
  const availableProfile = PROFILE_FIELDS.filter((p) => !usedProfile.has(p.key));

  const addCustom = () => {
    const field = createCustomField(newType, "New question", fields.map((f) => f.fieldId));
    update([...fields, field]);
    setEditingIndex(fields.length);
  };
  const addProfile = () => {
    if (!newProfileKey) return;
    update([...fields, createProfileField(newProfileKey, { required: false })]);
    setNewProfileKey("");
  };

  return (
    <div>
      {registrationCount > 0 && (
        <div style={{ marginBottom: "1rem" }}>
          <Alert tone="warning" title={`${registrationCount} registration${registrationCount === 1 ? "" : "s"} already received`}>
            Changes to these fields apply to new registrations only. Removed fields keep their saved answers (shown in the admin view and CSV).
          </Alert>
        </div>
      )}
      {listError && <div style={{ marginBottom: "1rem" }}><Alert tone="danger">{listError}</Alert></div>}

      <ol className={styles.builderList} aria-label="Registration fields in form order">
        {fields.map((f, i) => {
          const type = getFieldType(f.type);
          const mandatory = f.source === "profile" && MANDATORY_PROFILE_KEYS.includes(f.profileKey);
          const hasErr = !!errorsByIndex[i];
          return (
            <li key={f.fieldId} className={`${styles.builderItem} ${hasErr ? styles.builderItemInvalid : ""}`}>
              <div className={styles.builderOrder}>
                <button type="button" className={`${commonStyles.iconBtn} ${styles.orderBtn}`} onClick={() => move(i, -1)} disabled={disabled || i === 0} aria-label={`Move ${f.label} up`}><ArrowUp size={14} aria-hidden="true" /></button>
                <button type="button" className={`${commonStyles.iconBtn} ${styles.orderBtn}`} onClick={() => move(i, 1)} disabled={disabled || i === fields.length - 1} aria-label={`Move ${f.label} down`}><ArrowDown size={14} aria-hidden="true" /></button>
              </div>
              <div className={styles.builderMain}>
                <div className={styles.builderLabel}>{f.label}</div>
                <div className={styles.builderMeta}>
                  <span className={`${commonStyles.badge} ${commonStyles.tone_info}`}>{f.source === "profile" ? "Member profile field" : "Custom field"}</span>
                  <span className={`${commonStyles.badge} ${commonStyles.tone_neutral}`}>{type?.label || f.type}</span>
                  <span className={`${commonStyles.badge} ${f.required ? commonStyles.tone_warning : commonStyles.tone_neutral}`}>{f.required ? "Required" : "Optional"}</span>
                </div>
                {type?.hasOptions && f.options?.length > 0 && <div className={styles.builderOptions}>Options: {f.options.join(" · ")}</div>}
                {hasErr && <div className={formStyles.error} role="alert">{Object.values(errorsByIndex[i])[0]}</div>}
              </div>
              <div className={styles.builderActions}>
                <button type="button" className={commonStyles.iconBtn} onClick={() => setEditingIndex(i)} disabled={disabled} aria-label={`Edit ${f.label}`}><Pencil size={16} aria-hidden="true" /></button>
                <button type="button" className={commonStyles.iconBtn} onClick={() => remove(i)} disabled={disabled || mandatory} aria-label={mandatory ? `${f.label} is mandatory` : `Remove ${f.label}`} title={mandatory ? "Mandatory field" : undefined}><Trash2 size={16} aria-hidden="true" /></button>
              </div>
            </li>
          );
        })}
      </ol>

      <div className={styles.addRow}>
        <div className={`${formStyles.field} ${styles.addSelect}`}>
          <label className={formStyles.label} htmlFor="add-custom-type">Add custom field</label>
          <select id="add-custom-type" className={formStyles.select} value={newType} onChange={(e) => setNewType(e.target.value)} disabled={disabled}>
            {FIELD_TYPE_LIST.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
          </select>
        </div>
        <button type="button" className={commonStyles.btn} onClick={addCustom} disabled={disabled}><Plus size={16} aria-hidden="true" /> Add field</button>
      </div>

      {availableProfile.length > 0 && (
        <div className={styles.addRow} style={{ marginTop: "1rem" }}>
          <div className={`${formStyles.field} ${styles.addSelect}`}>
            <label className={formStyles.label} htmlFor="add-profile">Add member profile field</label>
            <select id="add-profile" className={formStyles.select} value={newProfileKey} onChange={(e) => setNewProfileKey(e.target.value)} disabled={disabled}>
              <option value="">Choose…</option>
              {availableProfile.map((p) => <option key={p.key} value={p.key}>{p.label}</option>)}
            </select>
          </div>
          <button type="button" className={commonStyles.btnOutline} onClick={addProfile} disabled={disabled || !newProfileKey}><Plus size={16} aria-hidden="true" /> Add profile field</button>
        </div>
      )}

      {editingIndex !== null && fields[editingIndex] && (
        <RegistrationFieldEditor
          field={fields[editingIndex]}
          lockType={lockedFieldIds.has(fields[editingIndex].fieldId)}
          onCancel={() => setEditingIndex(null)}
          onSave={(updated) => { update(fields.map((f, i) => (i === editingIndex ? updated : f))); setEditingIndex(null); }}
        />
      )}
    </div>
  );
}
