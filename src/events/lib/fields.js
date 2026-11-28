import { PROFILE_FIELDS } from "../constants.js";
import { fieldIdFromLabel } from "./ids.js";
import { getFieldType } from "./fieldTypes.js";

/** Build a profile-backed registration field (type/validation are fixed). */
export function createProfileField(profileKey, overrides = {}) {
  const def = PROFILE_FIELDS.find((p) => p.key === profileKey);
  if (!def) throw new Error(`Unknown profile field: ${profileKey}`);
  return {
    fieldId: def.key,
    source: "profile",
    profileKey: def.key,
    label: def.label,
    type: def.type,
    placeholder: "",
    description: "",
    required: true,
    options: def.options ? [...def.options] : [],
    validation: { ...(def.validation || {}) },
    order: 0,
    ...overrides,
  };
}

/** Build a blank custom field of the given type with a unique id. */
export function createCustomField(type = "text", label = "New question", takenIds = []) {
  return {
    fieldId: fieldIdFromLabel(label, takenIds),
    source: "custom",
    profileKey: null,
    label,
    type,
    placeholder: "",
    description: "",
    required: false,
    options: type === "select" || type === "radio" || type === "checkbox" ? ["Option 1", "Option 2"] : [],
    imageUrl: "",
    validation: {},
    order: 0,
  };
}

/** Fields every new event starts with. */
export function defaultRegistrationFields() {
  return [
    createProfileField("name", { order: 0 }),
    createProfileField("email", { order: 1 }),
  ];
}

/**
 * Team registrations must collect enough information to identify every person,
 * independent of optional fields an administrator may remove from the leader's
 * individual form. Existing configured profile fields are retained as well.
 */
export function teamMemberProfileFields(fields = []) {
  const configured = sortFields(fields).filter((field) => field.source === "profile");
  const byKey = new Map(configured.map((field) => [field.profileKey, field]));
  const requiredKeys = ["name", "email", "phone", "usn"];
  for (const key of requiredKeys) {
    if (!byKey.has(key)) byKey.set(key, createProfileField(key, { required: true }));
  }
  return [...byKey.values()].map((field, index) => ({ ...field, required: true, order: index }));
}

export const isProfileField = (f) => f.source === "profile";
export const isCustomField = (f) => f.source !== "profile";

/** Sort by `order`, falling back to array position. */
export function sortFields(fields = []) {
  return [...fields]
    .map((f, i) => ({ f, i }))
    .sort((a, b) => (a.f.order ?? a.i) - (b.f.order ?? b.i) || a.i - b.i)
    .map(({ f }) => f);
}

const WIDE_TYPES = new Set(["textarea", "radio", "checkbox", "yesno"]);
/** Fields that should span the full width of the form grid. */
export const isWideField = (field) => WIDE_TYPES.has(field.type);

/** Initial form values: profile data where known, empty values otherwise. */
export function buildInitialValues(fields, profile = {}) {
  const values = {};
  for (const f of fields) {
    const type = getFieldType(f.type);
    const empty = type ? type.emptyValue() : "";
    values[f.fieldId] = f.source === "profile" ? (profile[f.profileKey] ?? empty) : empty;
  }
  return values;
}
