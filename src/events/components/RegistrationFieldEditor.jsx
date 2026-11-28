import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { FIELD_TYPE_LIST, getFieldType } from "../lib/fieldTypes.js";
import { validateFieldDefinition } from "../lib/validation.js";
import { MANDATORY_PROFILE_KEYS } from "../constants.js";
import { uploadImageToCloudinary } from "../services/cloudinaryUploadService.js";
import Dialog from "./Dialog.jsx";
import FieldError from "./FieldError.jsx";
import commonStyles from "../styles/Common.module.css";
import formStyles from "../styles/Form.module.css";
import styles from "../styles/Admin.module.css";

const numOrNull = (v) => (v === "" || v === null || v === undefined ? null : Number(v));
const TEXT_LIKE = new Set(["text", "textarea", "email", "phone", "number", "url"]);

/** Dialog for editing one registration field definition. */
export default function RegistrationFieldEditor({ field, lockType, onSave, onCancel }) {
  const [draft, setDraft] = useState(() => structuredClone(field));
  const [errors, setErrors] = useState({});
  const [uploadingImage, setUploadingImage] = useState(false);
  const [uploadError, setUploadError] = useState(null);
  const isProfile = draft.source === "profile";
  const mandatory = isProfile && MANDATORY_PROFILE_KEYS.includes(draft.profileKey);
  const type = getFieldType(draft.type);
  const keys = type?.validationKeys || [];
  const rules = draft.validation || {};

  const set = (patch) => setDraft((d) => ({ ...d, ...patch }));
  const setRule = (key, value) => setDraft((d) => {
    const next = { ...(d.validation || {}) };
    if (value === null || value === "" || value === false) delete next[key];
    else next[key] = value;
    return { ...d, validation: next };
  });

  const changeType = (newType) => {
    const t = getFieldType(newType);
    set({ type: newType, options: t?.hasOptions ? (draft.options?.length ? draft.options : ["Option 1", "Option 2"]) : [], validation: {} });
  };

  const uploadInstructionImage = async (file) => {
    if (!file) return;
    setUploadError(null);
    setUploadingImage(true);
    try {
      const uploaded = await uploadImageToCloudinary(file);
      set({ imageUrl: uploaded.url });
    } catch (error) {
      setUploadError(error.message || "Image upload failed.");
    } finally {
      setUploadingImage(false);
    }
  };

  const save = () => {
    const cleaned = { ...draft, label: draft.label.trim(), options: (draft.options || []).map((o) => o.trim()) };
    const found = validateFieldDefinition(cleaned);
    setErrors(found);
    if (Object.keys(found).length === 0) onSave(cleaned);
  };

  const rangeType = draft.type === "date" ? "date" : draft.type === "time" ? "time" : "number";

  return (
    <Dialog title={isProfile ? `Edit profile field: ${draft.label}` : "Edit field"} onClose={onCancel} wide>
      <div className={formStyles.form}>
        <div className={formStyles.field}>
          <label className={formStyles.label} htmlFor="fe-label">Label <span className={formStyles.required} aria-hidden="true">*</span></label>
          <input id="fe-label" className={`${formStyles.input} ${errors.label ? formStyles.invalid : ""}`} value={draft.label} maxLength={100} onChange={(e) => set({ label: e.target.value })} aria-invalid={errors.label ? true : undefined} aria-describedby={errors.label ? "fe-label-err" : undefined} />
          <FieldError id="fe-label-err" message={errors.label} />
        </div>

        {draft.type === "display" && (
          <div className={formStyles.field}>
            <label className={formStyles.label} htmlFor="fe-image-upload">Instruction image</label>
            <input id="fe-image-url" className={formStyles.input} type="url" value={draft.imageUrl || ""} placeholder="https://… (for example, a payment QR image)" onChange={(e) => set({ imageUrl: e.target.value })} />
            <p className={formStyles.hint}>Participants only see this block; they do not enter an answer.</p>
            <input id="fe-image-upload" className={formStyles.input} type="file" accept="image/png,image/jpeg,image/webp" disabled={uploadingImage} onChange={(e) => uploadInstructionImage(e.target.files?.[0])} />
            <p className={formStyles.hint}>{uploadingImage ? "Uploading image…" : draft.imageUrl ? "Image uploaded to Cloudinary. Choose another file to replace it." : "Upload a payment QR or other instruction image. PNG, JPEG, or WebP; maximum 5 MB."}</p>
            {uploadError && <FieldError message={uploadError} />}
            {draft.imageUrl && <img className={styles.instructionPreview} src={draft.imageUrl} alt="Instruction preview" />}
          </div>
        )}

        {!isProfile && (
          <div className={formStyles.field}>
            <label className={formStyles.label} htmlFor="fe-type">Field type</label>
            <select id="fe-type" className={formStyles.select} value={draft.type} disabled={lockType} onChange={(e) => changeType(e.target.value)} aria-describedby={lockType ? "fe-type-hint" : undefined}>
              {FIELD_TYPE_LIST.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
            </select>
            {lockType && <p id="fe-type-hint" className={formStyles.hint}>The type of a saved field is locked so existing responses stay valid. Add a new field to use a different type.</p>}
          </div>
        )}

        <div className={formStyles.field}>
          <label className={formStyles.label} htmlFor="fe-desc">Help text</label>
          <input id="fe-desc" className={formStyles.input} value={draft.description || ""} maxLength={300} onChange={(e) => set({ description: e.target.value })} />
          <FieldError message={errors.description} id="fe-desc-err" />
        </div>

        {(TEXT_LIKE.has(draft.type)) && (
          <div className={formStyles.field}>
            <label className={formStyles.label} htmlFor="fe-ph">Placeholder</label>
            <input id="fe-ph" className={formStyles.input} value={draft.placeholder || ""} maxLength={100} onChange={(e) => set({ placeholder: e.target.value })} />
          </div>
        )}

        <label className={formStyles.toggleRow}>
          <input type="checkbox" checked={mandatory ? true : !!draft.required} disabled={mandatory} onChange={(e) => set({ required: e.target.checked })} />
          Required{mandatory ? " (always required)" : ""}
        </label>

        {!isProfile && type?.hasOptions && (
          <div className={formStyles.field} role="group" aria-labelledby="fe-opt-label">
            <span id="fe-opt-label" className={formStyles.label}>Options</span>
            <div className={styles.optionsEditor}>
              {(draft.options || []).map((opt, i) => (
                <div key={i} className={styles.optionRow}>
                  <input className={formStyles.input} aria-label={`Option ${i + 1}`} value={opt} maxLength={100}
                    onChange={(e) => set({ options: draft.options.map((o, j) => (j === i ? e.target.value : o)) })} />
                  <button type="button" className={commonStyles.iconBtn} aria-label={`Remove option ${i + 1}`} disabled={draft.options.length <= 2}
                    onClick={() => set({ options: draft.options.filter((_, j) => j !== i) })}>
                    <Trash2 size={16} aria-hidden="true" />
                  </button>
                </div>
              ))}
              <div>
                <button type="button" className={`${commonStyles.btnOutline} ${commonStyles.btnSmall}`} onClick={() => set({ options: [...(draft.options || []), `Option ${(draft.options || []).length + 1}`] })}>
                  <Plus size={16} aria-hidden="true" /> Add option
                </button>
              </div>
            </div>
            <FieldError id="fe-options-err" message={errors.options} />
          </div>
        )}

        {!isProfile && (keys.length > 0) && (
          <fieldset className={formStyles.group}>
            <legend className={formStyles.legend}>Validation</legend>
            <div className={styles.twoCol}>
              {keys.includes("minLength") && (
                <div className={formStyles.field}>
                  <label className={formStyles.label} htmlFor="fe-minlen">Minimum length</label>
                  <input id="fe-minlen" type="number" min="0" className={formStyles.input} value={rules.minLength ?? ""} onChange={(e) => setRule("minLength", numOrNull(e.target.value))} />
                  <FieldError id="fe-minlen-err" message={errors.minLength} />
                </div>
              )}
              {keys.includes("maxLength") && (
                <div className={formStyles.field}>
                  <label className={formStyles.label} htmlFor="fe-maxlen">Maximum length</label>
                  <input id="fe-maxlen" type="number" min="0" className={formStyles.input} value={rules.maxLength ?? ""} onChange={(e) => setRule("maxLength", numOrNull(e.target.value))} />
                  <FieldError id="fe-maxlen-err" message={errors.maxLength} />
                </div>
              )}
              {keys.includes("min") && (
                <div className={formStyles.field}>
                  <label className={formStyles.label} htmlFor="fe-min">{draft.type === "checkbox" ? "Minimum selections" : "Minimum"}</label>
                  <input id="fe-min" type={rangeType === "number" || draft.type === "checkbox" ? "number" : rangeType} className={formStyles.input}
                    value={rules.min ?? ""} onChange={(e) => setRule("min", rangeType === "number" || draft.type === "checkbox" ? numOrNull(e.target.value) : e.target.value || null)} />
                  <FieldError id="fe-min-err" message={errors.min} />
                </div>
              )}
              {keys.includes("max") && (
                <div className={formStyles.field}>
                  <label className={formStyles.label} htmlFor="fe-max">{draft.type === "checkbox" ? "Maximum selections" : "Maximum"}</label>
                  <input id="fe-max" type={rangeType === "number" || draft.type === "checkbox" ? "number" : rangeType} className={formStyles.input}
                    value={rules.max ?? ""} onChange={(e) => setRule("max", rangeType === "number" || draft.type === "checkbox" ? numOrNull(e.target.value) : e.target.value || null)} />
                  <FieldError id="fe-max-err" message={errors.max} />
                </div>
              )}
            </div>
            {keys.includes("integer") && (
              <label className={formStyles.toggleRow} style={{ marginTop: "0.75rem" }}>
                <input type="checkbox" checked={!!rules.integer} onChange={(e) => setRule("integer", e.target.checked)} /> Whole numbers only
              </label>
            )}
            {keys.includes("pattern") && (
              <div className={styles.twoCol} style={{ marginTop: "0.75rem" }}>
                <div className={formStyles.field}>
                  <label className={formStyles.label} htmlFor="fe-pattern">Pattern (regular expression)</label>
                  <input id="fe-pattern" className={formStyles.input} value={rules.pattern ?? ""} placeholder="^[A-Z]{3}[0-9]{3}$" onChange={(e) => setRule("pattern", e.target.value)} />
                  <FieldError id="fe-pattern-err" message={errors.pattern} />
                </div>
                <div className={formStyles.field}>
                  <label className={formStyles.label} htmlFor="fe-patmsg">Message when it doesn&rsquo;t match</label>
                  <input id="fe-patmsg" className={formStyles.input} value={rules.patternMessage ?? ""} maxLength={150} onChange={(e) => setRule("patternMessage", e.target.value)} />
                </div>
              </div>
            )}
          </fieldset>
        )}
      </div>

      <div className={commonStyles.dialogActions}>
        <button type="button" className={commonStyles.btnOutline} onClick={onCancel}>Cancel</button>
        <button type="button" className={commonStyles.btn} onClick={save}>Save field</button>
      </div>
    </Dialog>
  );
}
