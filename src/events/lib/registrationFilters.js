import { toDate } from "./dates.js";

/** Client-side search / filter / sort over already-loaded registrations. */
export function filterRegistrations(registrations, { search = "", participantType = "", sort = "newest" } = {}) {
  const q = search.trim().toLowerCase();
  let out = registrations.filter((r) => {
    if (participantType && r.participantType !== participantType) return false;
    if (!q) return true;
    const p = r.profileSnapshot || {};
    const haystack = [p.name, p.email, p.usn, p.phone, p.branch, p.college, r.referenceNumber]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();
    return haystack.includes(q);
  });
  const time = (r) => toDate(r.registeredAt)?.getTime() ?? 0;
  out = [...out].sort((a, b) => (sort === "oldest" ? time(a) - time(b) : time(b) - time(a)));
  return out;
}
