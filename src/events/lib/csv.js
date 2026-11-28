import { PARTICIPANT_TYPE_LABELS, PROFILE_FIELDS, PROFILE_KEYS } from "../constants.js";
import { formatDateTime, toDate } from "./dates.js";
import { getFieldType } from "./fieldTypes.js";
import { sortFields } from "./fields.js";

/**
 * Neutralise spreadsheet formula injection: cells that begin with = + - @
 * (or tab / CR) are prefixed with an apostrophe so Excel/Sheets treat them as text.
 */
export function sanitizeCsvCell(value) {
  let s = value === null || value === undefined ? "" : String(value);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return s;
}

function escapeCsv(value) {
  const s = sanitizeCsvCell(value);
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function toCsv(headers, rows) {
  return [headers, ...rows].map((r) => r.map(escapeCsv).join(",")).join("\r\n");
}

/**
 * Columns used by both the admin table and CSV export:
 * current form fields in order, plus any orphaned response keys
 * (fields removed after people had already registered).
 */
export function buildResponseColumns(event, registrations = []) {
  const fields = sortFields(event?.registrationFields || []);
  const known = new Set(fields.map((f) => f.fieldId));
  const columns = fields
    .filter((f) => f.source !== "profile")
    .map((f) => ({ key: f.fieldId, label: f.label, type: f.type, field: f }));

  const extraKeys = new Set();
  const extraProfile = new Set();
  for (const r of registrations) {
    Object.keys(r.responses || {}).forEach((k) => !known.has(k) && extraKeys.add(k));
    Object.keys(r.profileSnapshot || {}).forEach((k) => !known.has(k) && extraProfile.add(k));
  }
  extraKeys.forEach((k) => columns.push({ key: k, label: `${k} (removed field)`, type: "text", field: null }));
  uniquifyLabels(columns);
  return { columns, extraProfileKeys: [...extraProfile] };
}

/** Keep every value while making duplicate human labels unambiguous in CSVs. */
function uniquifyLabels(columns, used = new Set()) {
  for (const column of columns) {
    const base = (column.label || column.key || "Field").trim() || "Field";
    let label = base;
    let number = 2;
    while (used.has(label.toLowerCase())) label = `${base} (${number++})`;
    used.add(label.toLowerCase());
    column.csvLabel = label;
  }
  return used;
}

export function formatResponse(column, value) {
  const type = getFieldType(column.type);
  if (value === undefined || value === null) return "";
  return type ? type.format(value, column.field) : String(value);
}

function standardColumns(event, includeAttendance) {
  const columns = [
    { label: "Serial Number", value: (_r, index) => index + 1 },
    { label: "Registration Reference Number", value: (r) => r.referenceNumber || "" },
    { label: "Participant Name", value: (r) => r.profileSnapshot?.name || "" },
    { label: "Email Address", value: (r) => r.profileSnapshot?.email || "" },
    { label: "Phone Number", value: (r) => r.profileSnapshot?.phone || "" },
    { label: "USN", value: (r) => r.profileSnapshot?.usn || "" },
    { label: "Branch / Department", value: (r) => r.profileSnapshot?.branch || "" },
    { label: "Semester / Year", value: (r) => r.profileSnapshot?.year || "" },
    { label: "College / Institution", value: (r) => r.profileSnapshot?.college || "" },
    { label: "PES Membership Status", value: (r) => PARTICIPANT_TYPE_LABELS[r.participantType] || r.participantType || "" },
    { label: "Event Name", value: () => event?.title || "" },
    { label: "Event ID / Slug", value: () => event?.id || "" },
    { label: "Registration Status", value: (r) => r.status || "" },
    { label: "Registration Date and Time", value: (r) => toDate(r.registeredAt) ? formatDateTime(r.registeredAt) : "" },
    { label: "Registration Category", value: (r) => PARTICIPANT_TYPE_LABELS[r.participantType] || r.participantType || "" },
    { label: "Team Name", value: (r) => r.team?.name || "" },
    { label: "Team Member Count", value: (r) => r.team?.memberCount || "" },
    { label: "Payment Currency", value: (r) => r.payment?.currency || "" },
    { label: "Amount To Pay", value: (r) => r.payment?.total ?? "" },
  ];
  if (includeAttendance) columns.push(
    { label: "Attendance Status", value: (r) => r.attendanceStatus || "NOT_CHECKED_IN" },
    { label: "Checked In At", value: (r) => toDate(r.checkedInAt) ? formatDateTime(r.checkedInAt) : "" },
    { label: "Checked In By", value: (r) => r.checkedInBy?.email || r.checkedInBy?.uid || "" },
  );
  return columns;
}

function configuredColumns(event, registrations, usedLabels) {
  const fields = sortFields(event?.registrationFields || []);
  const configuredProfile = new Set(fields.filter((f) => f.source === "profile").map((f) => f.profileKey));
  const profileColumns = PROFILE_FIELDS
    .filter((field) => configuredProfile.has(field.key))
    .map((field) => ({ key: field.key, label: field.label, source: "profile", type: field.type, field }));
  const { columns: responseColumns, extraProfileKeys } = buildResponseColumns(event, registrations);
  extraProfileKeys.filter((key) => PROFILE_KEYS.includes(key) && !configuredProfile.has(key)).forEach((key) => {
    profileColumns.push({ key, label: `${key} (saved profile)`, source: "profile", type: "text", field: null });
  });
  const all = [...profileColumns, ...responseColumns.map((column) => ({ ...column, source: "response" }))];
  uniquifyLabels(all, usedLabels);
  return all;
}

function buildComprehensiveCsv(event, registrations, includeAttendance) {
  const standard = standardColumns(event, includeAttendance);
  const usedLabels = uniquifyLabels(standard);
  const fields = configuredColumns(event, registrations, usedLabels);
  const headers = [...standard.map((column) => column.csvLabel), ...fields.map((column) => column.csvLabel)];
  const rows = registrations.map((registration, index) => [
    ...standard.map((column) => column.value(registration, index)),
    ...fields.map((column) => column.source === "profile"
      ? formatResponse(column, registration.profileSnapshot?.[column.key])
      : formatResponse(column, registration.responses?.[column.key])),
  ]);
  return toCsv(headers, rows);
}

/** Full registration report, including every configured form field. */
export function buildRegistrationsCsv(event, registrations) {
  return buildComprehensiveCsv(event, registrations, false);
}

/** Full attendance report; includes registered-but-unchecked-in participants. */
export function buildAttendanceCsv(event, registrations) {
  return buildComprehensiveCsv(event, registrations, true);
}
