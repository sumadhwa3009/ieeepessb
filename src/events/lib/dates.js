/** Date helpers. Firestore Timestamps expose `toDate()`; we normalise to Date. */

export function toDate(value) {
  if (!value) return null;
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value;
  if (typeof value.toDate === "function") return value.toDate();
  if (typeof value === "number" || typeof value === "string") {
    const d = new Date(value);
    return Number.isNaN(d.getTime()) ? null : d;
  }
  return null;
}

const dateTimeFmt = new Intl.DateTimeFormat("en-IN", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
});

const dateFmt = new Intl.DateTimeFormat("en-IN", {
  day: "numeric",
  month: "long",
  year: "numeric",
});

export function formatDateTime(value) {
  const d = toDate(value);
  return d ? dateTimeFmt.format(d) : "—";
}

export function formatDate(value) {
  const d = toDate(value);
  return d ? dateFmt.format(d) : "—";
}

/** "October 24–25, 2026" style range. */
export function formatDateRange(start, end) {
  const s = toDate(start);
  const e = toDate(end);
  if (!s) return "—";
  if (!e) return formatDate(s);
  if (s.toDateString() === e.toDateString()) return formatDate(s);
  const sameMonth =
    s.getMonth() === e.getMonth() && s.getFullYear() === e.getFullYear();
  if (sameMonth) {
    const month = s.toLocaleString("en-IN", { month: "long" });
    return `${month} ${s.getDate()}–${e.getDate()}, ${s.getFullYear()}`;
  }
  return `${formatDate(s)} – ${formatDate(e)}`;
}

/** Value for <input type="datetime-local"> in the browser's local zone. */
export function toDateTimeLocalValue(value) {
  const d = toDate(value);
  if (!d) return "";
  const pad = (n) => String(n).padStart(2, "0");
  return (
    `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}` +
    `T${pad(d.getHours())}:${pad(d.getMinutes())}`
  );
}

/** Parse the value of a datetime-local input (local time) into a Date. */
export function fromDateTimeLocalValue(str) {
  if (!str) return null;
  const d = new Date(str);
  return Number.isNaN(d.getTime()) ? null : d;
}

export function timeRemainingLabel(target, now = new Date()) {
  const t = toDate(target);
  if (!t) return "";
  const diff = t.getTime() - now.getTime();
  if (diff <= 0) return "";
  const mins = Math.floor(diff / 60000);
  if (mins < 60) return `${Math.max(mins, 1)} min left`;
  const hours = Math.floor(mins / 60);
  if (hours < 48) return `${hours} hr left`;
  return `${Math.floor(hours / 24)} days left`;
}
