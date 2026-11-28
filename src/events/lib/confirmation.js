import { formatDateRange, formatDateTime } from "./dates.js";

/** Plain-text confirmation the participant can save. */
export function buildConfirmationText(event, registration) {
  const lines = [
    "IEEE PES BMSIT&M — Registration Confirmation",
    "============================================",
    `Event:        ${event.title}`,
    `Reference:    ${registration.referenceNumber}`,
    `Participant:  ${registration.profileSnapshot?.name || ""}`,
    `Email:        ${registration.profileSnapshot?.email || ""}`,
    `Status:       ${registration.status}`,
    `Date:         ${formatDateRange(event.startDate, event.endDate)}`,
    `Venue:        ${event.venue}`,
    `Registered:   ${registration.registeredAt ? formatDateTime(registration.registeredAt) : ""}`,
  ];
  if (event.instructions) lines.push("", "Important instructions:", event.instructions);
  return lines.join("\n");
}

