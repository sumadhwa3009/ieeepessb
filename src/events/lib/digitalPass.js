import { jsPDF } from "jspdf";
import QRCode from "qrcode";
import { formatDateRange } from "./dates.js";
import { attendanceQrPayload } from "./attendance.js";

export async function createPassQrDataUrl(attendanceToken) {
  const payload = attendanceQrPayload(attendanceToken);
  if (!payload) return null;
  return QRCode.toDataURL(payload, { errorCorrectionLevel: "M", margin: 1, width: 280 });
}

/** Generate the attendee-held pass locally; no personal data leaves the browser. */
export async function downloadDigitalPass(event, registration) {
  const qr = await createPassQrDataUrl(registration.attendanceToken);
  if (!qr) throw new Error("This registration does not yet have an attendance pass.");

  const pdf = new jsPDF({ unit: "mm", format: "a5" });
  pdf.setFillColor(0, 74, 117);
  pdf.rect(0, 0, 148, 34, "F");
  pdf.setTextColor(255, 255, 255);
  pdf.setFontSize(19);
  pdf.text("IEEE PES BMSIT&M", 12, 17);
  pdf.setFontSize(11);
  pdf.text("Event registration pass", 12, 25);

  pdf.setTextColor(31, 41, 55);
  pdf.setFontSize(16);
  pdf.text(event.title, 12, 47, { maxWidth: 124 });
  pdf.setFontSize(10.5);
  let y = 62;
  const details = [
    ["Participant", registration.profileSnapshot?.name || ""],
    ["Reference", registration.referenceNumber || ""],
    ["Date", formatDateRange(event.startDate, event.endDate)],
    ["Venue", event.venue || ""],
  ];
  details.forEach(([label, value]) => {
    pdf.setFont("helvetica", "bold");
    pdf.text(`${label}:`, 12, y);
    pdf.setFont("helvetica", "normal");
    pdf.text(String(value), 42, y, { maxWidth: 90 });
    y += 10;
  });
  pdf.addImage(qr, "PNG", 48, 105, 52, 52);
  pdf.setFontSize(8.5);
  pdf.text("Present this QR code to an authorised event administrator for check-in.", 12, 166, { maxWidth: 124, align: "center" });
  pdf.save(`${event.id}-event-pass.pdf`);
}
