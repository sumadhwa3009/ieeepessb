import { LIMITS } from "../constants.js";

/**
 * Field-type registry.
 *
 * To add a new field type: add one entry here (and, if it needs a special
 * input control, a case in components/FormFieldRenderer.jsx). Validation,
 * display formatting, CSV export and the admin builder all read this registry.
 *
 * Value representation (what is stored in `responses[fieldId]`):
 *   text/textarea/email/phone/url/select/radio  -> string
 *   number                                      -> number
 *   checkbox                                    -> string[]  (subset of options)
 *   yesno                                       -> boolean
 *   date                                        -> "YYYY-MM-DD"
 *   time                                        -> "HH:mm" (24h)
 *   image                                       -> upload descriptor { name, url, path, contentType, size }
 *   display                                     -> no participant value; an instructional block
 *
 * Unanswered optional fields are simply omitted from `responses`.
 */

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^\+?\d{7,15}$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

const isBlankString = (v) => typeof v === "string" && v.trim() === "";

function isValidIsoDate(str) {
  if (!DATE_RE.test(str)) return false;
  const [y, m, d] = str.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

export function safeRegExp(pattern) {
  if (!pattern || pattern.length > LIMITS.PATTERN_MAX_LENGTH) return null;
  try {
    return new RegExp(pattern);
  } catch {
    return null;
  }
}

function lengthChecks(value, field, hardMax) {
  const v = field.validation || {};
  const max = Math.min(v.maxLength || hardMax, hardMax);
  if (v.minLength && value.length < v.minLength) {
    return `Enter at least ${v.minLength} characters.`;
  }
  if (value.length > max) return `Enter at most ${max} characters.`;
  return null;
}

function patternCheck(value, field) {
  const v = field.validation || {};
  if (!v.pattern) return null;
  const re = safeRegExp(v.pattern);
  if (!re) return null; // invalid patterns are rejected when the event is saved
  return re.test(value) ? null : v.patternMessage || "This value is not in the expected format.";
}

const textual = (hardMax) => ({
  emptyValue: () => "",
  normalize: (value) => (typeof value === "string" ? value.trim() : value),
  validate: (value, field) =>
    typeof value !== "string"
      ? "Enter a valid value."
      : lengthChecks(value, field, hardMax) || patternCheck(value, field),
  format: (value) => String(value ?? ""),
});

const choiceValidate = (value, field) =>
  typeof value === "string" && (field.options || []).includes(value)
    ? null
    : "Choose one of the available options.";

export const FIELD_TYPES = Object.freeze({
  display: {
    id: "display",
    label: "Instruction / image (display only)",
    validationKeys: [],
    emptyValue: () => null,
    normalize: () => null,
    validate: () => null,
    format: () => "",
    isDisplayOnly: true,
  },
  image: {
    id: "image",
    label: "Image upload",
    validationKeys: [],
    emptyValue: () => null,
    normalize: (v) => v,
    validate: (v) => {
      if (v instanceof File) {
        if (!v.type.startsWith("image/")) return "Choose an image file.";
        if (v.size > LIMITS.IMAGE_MAX_BYTES) return "Image must be 5 MB or smaller.";
        return null;
      }
      return v && typeof v === "object" && typeof v.url === "string" ? null : "Choose an image file.";
    },
    format: (v) => v?.name || "Image uploaded",
  },
  text: {
    id: "text",
    label: "Short Text",
    validationKeys: ["minLength", "maxLength", "pattern"],
    ...textual(LIMITS.TEXT_HARD_MAX),
  },
  textarea: {
    id: "textarea",
    label: "Long Text",
    validationKeys: ["minLength", "maxLength"],
    ...textual(LIMITS.TEXTAREA_HARD_MAX),
  },
  email: {
    id: "email",
    label: "Email",
    validationKeys: [],
    emptyValue: () => "",
    normalize: (v) => (typeof v === "string" ? v.trim() : v),
    validate: (v) =>
      typeof v === "string" && v.length <= 254 && EMAIL_RE.test(v)
        ? null
        : "Enter a valid email address.",
    format: (v) => String(v ?? ""),
  },
  phone: {
    id: "phone",
    label: "Phone",
    validationKeys: [],
    emptyValue: () => "",
    normalize: (v) => (typeof v === "string" ? v.replace(/[\s\-()]/g, "") : v),
    validate: (v) =>
      typeof v === "string" && PHONE_RE.test(v)
        ? null
        : "Enter a valid phone number (7–15 digits, optional leading +).",
    format: (v) => String(v ?? ""),
  },
  number: {
    id: "number",
    label: "Number",
    validationKeys: ["min", "max", "integer"],
    emptyValue: () => "",
    normalize: (v) => {
      if (v === "" || v === null || v === undefined) return v;
      if (typeof v === "number") return v;
      const n = Number(String(v).trim());
      return Number.isNaN(n) ? v : n;
    },
    validate: (v, field) => {
      if (typeof v !== "number" || !Number.isFinite(v)) return "Enter a valid number.";
      const rules = field.validation || {};
      if (rules.integer && !Number.isInteger(v)) return "Enter a whole number.";
      if (typeof rules.min === "number" && v < rules.min) return `Must be at least ${rules.min}.`;
      if (typeof rules.max === "number" && v > rules.max) return `Must be at most ${rules.max}.`;
      return null;
    },
    format: (v) => String(v ?? ""),
  },
  select: {
    id: "select",
    label: "Dropdown",
    hasOptions: true,
    validationKeys: [],
    emptyValue: () => "",
    normalize: (v) => v,
    validate: choiceValidate,
    format: (v) => String(v ?? ""),
  },
  radio: {
    id: "radio",
    label: "Radio Buttons",
    hasOptions: true,
    validationKeys: [],
    emptyValue: () => "",
    normalize: (v) => v,
    validate: choiceValidate,
    format: (v) => String(v ?? ""),
  },
  checkbox: {
    id: "checkbox",
    label: "Checkboxes (multiple)",
    hasOptions: true,
    validationKeys: ["min", "max"], // number of selections
    emptyValue: () => [],
    normalize: (v) => (Array.isArray(v) ? [...new Set(v)] : v),
    validate: (v, field) => {
      if (!Array.isArray(v)) return "Choose from the available options.";
      const options = field.options || [];
      if (v.some((x) => !options.includes(x))) return "Choose from the available options.";
      const rules = field.validation || {};
      if (typeof rules.min === "number" && v.length < rules.min) {
        return `Select at least ${rules.min}.`;
      }
      if (typeof rules.max === "number" && v.length > rules.max) {
        return `Select at most ${rules.max}.`;
      }
      return null;
    },
    format: (v) => (Array.isArray(v) ? v.join(", ") : ""),
  },
  yesno: {
    id: "yesno",
    label: "Yes / No",
    validationKeys: [],
    emptyValue: () => null,
    normalize: (v) => v,
    validate: (v) => (typeof v === "boolean" ? null : "Choose Yes or No."),
    format: (v) => (v === true ? "Yes" : v === false ? "No" : ""),
  },
  date: {
    id: "date",
    label: "Date",
    validationKeys: ["min", "max"], // ISO dates
    emptyValue: () => "",
    normalize: (v) => v,
    validate: (v, field) => {
      if (typeof v !== "string" || !isValidIsoDate(v)) return "Enter a valid date.";
      const rules = field.validation || {};
      if (rules.min && v < rules.min) return `Date must be on or after ${rules.min}.`;
      if (rules.max && v > rules.max) return `Date must be on or before ${rules.max}.`;
      return null;
    },
    format: (v) => String(v ?? ""),
  },
  time: {
    id: "time",
    label: "Time",
    validationKeys: ["min", "max"], // HH:mm
    emptyValue: () => "",
    normalize: (v) => v,
    validate: (v, field) => {
      if (typeof v !== "string" || !TIME_RE.test(v)) return "Enter a valid time.";
      const rules = field.validation || {};
      if (rules.min && v < rules.min) return `Time must be at or after ${rules.min}.`;
      if (rules.max && v > rules.max) return `Time must be at or before ${rules.max}.`;
      return null;
    },
    format: (v) => String(v ?? ""),
  },
  url: {
    id: "url",
    label: "URL",
    validationKeys: [],
    emptyValue: () => "",
    normalize: (v) => (typeof v === "string" ? v.trim() : v),
    validate: (v) => {
      if (typeof v !== "string" || v.length > 500) return "Enter a valid URL (https://…).";
      try {
        const u = new URL(v);
        return u.protocol === "http:" || u.protocol === "https:"
          ? null
          : "Only http:// and https:// links are allowed.";
      } catch {
        return "Enter a valid URL (https://…).";
      }
    },
    format: (v) => String(v ?? ""),
  },
});

export const FIELD_TYPE_LIST = Object.values(FIELD_TYPES);

export function getFieldType(typeId) {
  return FIELD_TYPES[typeId] || null;
}

/** True when a value counts as "not answered". */
export function isEmptyValue(value) {
  if (value === null || value === undefined) return true;
  if (isBlankString(value)) return true;
  if (Array.isArray(value)) return value.length === 0;
  return false;
}
