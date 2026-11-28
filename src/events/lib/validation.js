import {
  ELIGIBILITY,
  EVENT_STATUS_LIST,
  LIMITS,
  MANDATORY_PROFILE_KEYS,
  PARTICIPATION_MODE,
  REGISTRATION_SOURCE,
  PROFILE_FIELDS,
  PROFILE_KEYS,
} from "../constants.js";
import { toDate } from "./dates.js";
import { FIELD_TYPES, getFieldType, isEmptyValue, safeRegExp } from "./fieldTypes.js";
import { FIELD_ID_PATTERN, validateSlug } from "./ids.js";

/* ============================ Participant input ============================ */

/**
 * Validate a single field value. Returns an error message or null.
 */
export function validateFieldValue(field, rawValue) {
  const type = getFieldType(field.type);
  if (!type) return "Unsupported field type.";
  const value = type.normalize(rawValue, field);

  if (isEmptyValue(value)) {
    return field.required ? "This field is required." : null;
  }
  return type.validate(value, field);
}

/**
 * Validate a whole form.
 * @param fields  registrationFields definitions (profile + custom)
 * @param values  { [fieldId]: value } — profile and custom values together
 * @returns { errors: {fieldId: message}, isValid: boolean }
 */
export function validateForm(fields, values) {
  const errors = {};
  for (const field of fields) {
    const err = validateFieldValue(field, values[field.fieldId]);
    if (err) errors[field.fieldId] = err;
  }
  return { errors, isValid: Object.keys(errors).length === 0 };
}

/** Normalise + drop empty values so only real answers get stored. */
export function normalizeValues(fields, values) {
  const out = {};
  for (const field of fields) {
    const type = getFieldType(field.type);
    if (!type) continue;
    const v = type.normalize(values[field.fieldId], field);
    if (!isEmptyValue(v)) out[field.fieldId] = v;
  }
  return out;
}

/* ========================== Field definition (admin) ======================= */

/**
 * Validate one registration-field definition created in the form builder.
 * Returns { [prop]: message }.
 */
export function validateFieldDefinition(field) {
  const errors = {};

  if (!FIELD_ID_PATTERN.test(field.fieldId || "")) {
    errors.fieldId = "Field id must start with a letter and use lowercase letters, digits or underscores.";
  }
  const label = (field.label || "").trim();
  if (!label) errors.label = "Label is required.";
  else if (label.length > LIMITS.MAX_LABEL_LENGTH) {
    errors.label = `Label must be at most ${LIMITS.MAX_LABEL_LENGTH} characters.`;
  }
  if ((field.description || "").length > 300) errors.description = "Description must be at most 300 characters.";
  if ((field.placeholder || "").length > 100) errors.placeholder = "Placeholder must be at most 100 characters.";
  if (field.type === "display" && field.imageUrl) {
    try {
      const url = new URL(field.imageUrl);
      if (url.protocol !== "https:") errors.imageUrl = "Instruction images must use an https:// URL.";
    } catch {
      errors.imageUrl = "Enter a valid https:// image URL.";
    }
  }

  if (field.source === "profile") {
    if (!PROFILE_KEYS.includes(field.profileKey)) errors.profileKey = "Unknown profile field.";
    return errors; // type/validation/options are fixed for profile fields
  }

  const type = getFieldType(field.type);
  if (!type) {
    errors.type = "Choose a field type.";
    return errors;
  }

  if (type.hasOptions) {
    const options = (field.options || []).map((o) => String(o).trim());
    if (options.length < 2) errors.options = "Add at least two options.";
    else if (options.length > LIMITS.MAX_OPTIONS) errors.options = `At most ${LIMITS.MAX_OPTIONS} options.`;
    else if (options.some((o) => !o)) errors.options = "Options cannot be empty.";
    else if (options.some((o) => o.length > LIMITS.MAX_OPTION_LENGTH)) {
      errors.options = `Each option must be at most ${LIMITS.MAX_OPTION_LENGTH} characters.`;
    } else if (new Set(options).size !== options.length) errors.options = "Options must be unique.";
  }

  const v = field.validation || {};
  const usesKey = (k) => type.validationKeys?.includes(k);

  if (usesKey("minLength") || usesKey("maxLength")) {
    const hardMax = field.type === "textarea" ? LIMITS.TEXTAREA_HARD_MAX : LIMITS.TEXT_HARD_MAX;
    for (const k of ["minLength", "maxLength"]) {
      if (v[k] !== undefined && v[k] !== null) {
        if (!Number.isInteger(v[k]) || v[k] < 0) errors[k] = "Must be a non-negative whole number.";
        else if (v[k] > hardMax) errors[k] = `Cannot exceed ${hardMax}.`;
      }
    }
    if (!errors.minLength && !errors.maxLength && v.minLength != null && v.maxLength != null && v.minLength > v.maxLength) {
      errors.maxLength = "Maximum length must be at least the minimum length.";
    }
  }

  if (usesKey("min") && usesKey("max")) {
    if (v.min != null && v.max != null && v.min > v.max) errors.max = "Maximum must not be below the minimum.";
    if (field.type === "checkbox") {
      const n = (field.options || []).length;
      if (v.min != null && (!Number.isInteger(v.min) || v.min < 0 || v.min > n)) errors.min = "Minimum selections must be between 0 and the number of options.";
      if (v.max != null && (!Number.isInteger(v.max) || v.max < 1 || v.max > n)) errors.max = "Maximum selections must be between 1 and the number of options.";
    }
    if (field.type === "number") {
      for (const k of ["min", "max"]) {
        if (v[k] != null && !Number.isFinite(v[k])) errors[k] = "Enter a valid number.";
      }
    }
  }

  if (usesKey("pattern") && v.pattern) {
    if (v.pattern.length > LIMITS.PATTERN_MAX_LENGTH) errors.pattern = `Pattern must be at most ${LIMITS.PATTERN_MAX_LENGTH} characters.`;
    else if (!safeRegExp(v.pattern)) errors.pattern = "This is not a valid regular expression.";
  }

  return errors;
}

/* ============================ Event (admin input) ========================== */

/**
 * Validate an event input object (dates as Date objects).
 * `isNew` enables slug checks (slug is immutable after creation).
 * Returns { [prop]: message }.
 */
export function validateEventInput(input, { isNew = false } = {}) {
  const errors = {};
  const title = (input.title || "").trim();

  if (title.length < 3) errors.title = "Title must be at least 3 characters.";
  else if (title.length > LIMITS.TITLE_MAX) errors.title = `Title must be at most ${LIMITS.TITLE_MAX} characters.`;

  if (isNew) {
    const slugError = validateSlug(input.slug);
    if (slugError) errors.slug = slugError;
  }

  if ((input.shortDescription || "").length > LIMITS.SHORT_DESC_MAX) errors.shortDescription = `At most ${LIMITS.SHORT_DESC_MAX} characters.`;
  if ((input.description || "").length > LIMITS.DESC_MAX) errors.description = `At most ${LIMITS.DESC_MAX} characters.`;
  if ((input.instructions || "").length > LIMITS.INSTRUCTIONS_MAX) errors.instructions = `At most ${LIMITS.INSTRUCTIONS_MAX} characters.`;
  if ((input.venue || "").length > LIMITS.VENUE_MAX) errors.venue = `At most ${LIMITS.VENUE_MAX} characters.`;
  if (!(input.venue || "").trim()) errors.venue = "Venue is required.";

  if (input.bannerUrl) {
    try {
      const u = new URL(input.bannerUrl);
      if (u.protocol !== "https:") errors.bannerUrl = "Banner must be an https:// URL.";
    } catch {
      errors.bannerUrl = "Enter a valid https:// URL.";
    }
  }

  const start = toDate(input.startDate);
  const end = toDate(input.endDate);
  const deadline = toDate(input.registrationDeadline);
  const opensAt = toDate(input.registrationOpensAt);

  if (!start) errors.startDate = "Start date is required.";
  if (!end) errors.endDate = "End date is required.";
  if (start && end && end < start) errors.endDate = "End must not be before the start.";
  if (!deadline) errors.registrationDeadline = "Registration deadline is required.";
  else if (end && deadline > end) errors.registrationDeadline = "Deadline must not be after the event ends.";
  if (opensAt && deadline && opensAt >= deadline) errors.registrationOpensAt = "Registration must open before the deadline.";

  // Eligibility remains in stored legacy events, but new administration no
  // longer exposes it. Treat a missing value as the safe existing default.
  if (input.eligibility && !Object.values(ELIGIBILITY).includes(input.eligibility)) errors.eligibility = "Invalid eligibility setting.";
  if (!Object.values(PARTICIPATION_MODE).includes(input.participationMode || PARTICIPATION_MODE.INDIVIDUAL)) {
    errors.participationMode = "Choose an individual or team registration type.";
  }
  const maxTeamMembers = Number(input.maxTeamMembers || 1);
  if (!Number.isInteger(maxTeamMembers) || maxTeamMembers < 1 || maxTeamMembers > LIMITS.TEAM_MAX_MEMBERS) {
    errors.maxTeamMembers = `Team size must be between 1 and ${LIMITS.TEAM_MAX_MEMBERS}.`;
  }
  const payment = input.payment || {};
  if (payment.enabled) {
    if (!Number.isFinite(payment.ieeeMemberFee) || payment.ieeeMemberFee < 0) errors.ieeeMemberFee = "Enter a valid IEEE-member amount.";
    if (!Number.isFinite(payment.nonMemberFee) || payment.nonMemberFee < 0) errors.nonMemberFee = "Enter a valid non-member amount.";
    if (payment.currency !== "INR") errors.paymentCurrency = "Only INR is currently supported.";
  }
  if (input.status && !EVENT_STATUS_LIST.includes(input.status)) errors.status = "Invalid status.";
  const registration = input.registration || {};
  if (registration.enabled) {
    if (!Object.values(REGISTRATION_SOURCE).includes(registration.source)) errors.registrationSource = "Choose an internal or external registration source.";
    if (registration.source === REGISTRATION_SOURCE.EXTERNAL) {
      try {
        const url = new URL(registration.externalUrl);
        if (url.protocol !== "https:") errors.externalRegistrationUrl = "External registration must use an https:// URL.";
      } catch {
        errors.externalRegistrationUrl = "Enter a valid external registration URL.";
      }
    }
  }

  const fieldErrors = validateFieldList(input.registrationFields || []);
  if (fieldErrors.list) errors.registrationFields = fieldErrors.list;
  else if (Object.keys(fieldErrors.byIndex).length) {
    errors.registrationFields = "Some registration fields need attention.";
  }

  return errors;
}

/**
 * Validate the list as a whole (uniqueness, mandatory profile fields, count).
 * Returns { list?: string, byIndex: {index: {prop: message}} }.
 */
export function validateFieldList(fields) {
  const result = { byIndex: {} };
  if (fields.length > LIMITS.MAX_FIELDS) {
    result.list = `At most ${LIMITS.MAX_FIELDS} fields are allowed.`;
    return result;
  }
  const ids = new Set();
  const profileKeys = new Set();
  fields.forEach((f, i) => {
    const errs = validateFieldDefinition(f);
    if (ids.has(f.fieldId)) errs.fieldId = "Field id must be unique.";
    ids.add(f.fieldId);
    if (f.source === "profile") {
      if (profileKeys.has(f.profileKey)) errs.profileKey = "This profile field is already added.";
      profileKeys.add(f.profileKey);
    }
    if (Object.keys(errs).length) result.byIndex[i] = errs;
  });
  for (const key of MANDATORY_PROFILE_KEYS) {
    if (!profileKeys.has(key)) {
      result.list = `The "${PROFILE_FIELDS.find((p) => p.key === key).label}" field is mandatory.`;
      break;
    }
  }
  return result;
}

/** Reassign `order` to match array position. */
export function normalizeFieldOrder(fields) {
  return fields.map((f, i) => ({ ...f, order: i }));
}

export const SUPPORTED_FIELD_TYPE_IDS = Object.keys(FIELD_TYPES);
