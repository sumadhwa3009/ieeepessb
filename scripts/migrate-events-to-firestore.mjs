/*
 * Dry-run migration for src/data/eventsData.js.
 * It never writes unless BOTH --apply and --allow-writes are supplied.
 */
import eventsData from "../src/data/eventsData.js";

const apply = process.argv.includes("--apply");
const allowWrites = process.argv.includes("--allow-writes");
const EXCLUDED_UPCOMING_IDS = new Set(["killswitch-2-0", "innovolt-16-hour-hackathon"]);

const atNineAm = (date) => new Date(`${date}T09:00:00+05:30`);
const atFivePm = (date) => new Date(`${date}T17:00:00+05:30`);

function mapEvent(event) {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(event.id)) throw new Error(`Unsupported document id: ${event.id}`);
  if (!event.startDate) throw new Error(`${event.id} has no startDate.`);
  return {
    id: event.id,
    data: {
      title: event.title,
      slug: event.id,
      shortDescription: event.shortDescription || "",
      description: event.description || "",
      instructions: "",
      venue: event.venue || "BMSIT&M",
      bannerUrl: "",
      // Legacy records supply dates, not times. Review these placeholders before opening registration.
      startDate: atNineAm(event.startDate),
      endDate: atFivePm(event.endDate || event.startDate),
      registrationOpensAt: null,
      registrationDeadline: atFivePm(event.endDate || event.startDate),
      eligibility: "OPEN",
      registrationFields: [],
      // Every eligible source record is historical by migration policy. The
      // original date is preserved; COMPLETED prevents any new registration.
      status: "COMPLETED",
      isPublic: true,
      schemaVersion: 1,
      legacy: {
        source: "src/data/eventsData.js",
        migrationVersion: 1,
        displayDate: event.displayDate || "",
        type: event.type || "",
        galleryQuery: event.galleryQuery || "",
        vtoolsUrl: event.vtoolsUrl || null,
        registrationUrl: event.registrationUrl || null,
      },
    },
  };
}

const excludedUpcoming = eventsData.filter((event) => EXCLUDED_UPCOMING_IDS.has(event.id));
const eligibleSource = eventsData.filter((event) => !EXCLUDED_UPCOMING_IDS.has(event.id));
const mapped = eligibleSource.map(mapEvent);
const seen = new Set();
const duplicates = mapped.map(({ id }) => id).filter((id) => (seen.has(id) ? true : !seen.add(id)));

console.table(mapped.map(({ id, data }) => ({ id, title: data.title, status: data.status })));
console.log(`Source: ${eventsData.length} legacy event(s); ${mapped.length} eligible historical event(s); ${excludedUpcoming.length} excluded upcoming event(s).`);
console.table(excludedUpcoming.map((event) => ({ id: event.id, title: event.title, reason: "remains in existing upcoming-event workflow" })));
console.log(`Dry-run: ${mapped.length} candidate document(s); ${duplicates.length} duplicate id(s).`);
console.log("legacy.* retains source-only display data and requires reviewed combined Firestore rules.");

if (!apply) {
  console.log("No writes made. After review only: node scripts/migrate-events-to-firestore.mjs --apply --allow-writes");
  process.exit(duplicates.length ? 1 : 0);
}
if (!allowWrites) throw new Error("Refusing to write without --allow-writes.");
if (duplicates.length) throw new Error(`Refusing duplicate ids: ${duplicates.join(", ")}`);

const { applicationDefault, getApps, initializeApp } = await import("firebase-admin/app");
const { getFirestore, Timestamp } = await import("firebase-admin/firestore");
if (!process.env.GOOGLE_APPLICATION_CREDENTIALS) throw new Error("GOOGLE_APPLICATION_CREDENTIALS is required for --apply.");
if (!getApps().length) initializeApp({ credential: applicationDefault() });
const db = getFirestore();

for (const { id, data } of mapped) {
  const ref = db.collection("events").doc(id);
  if ((await ref.get()).exists) {
    console.log(`SKIP ${id}: existing document is never overwritten.`);
    continue;
  }
  await ref.create({
    ...data,
    startDate: Timestamp.fromDate(data.startDate),
    endDate: Timestamp.fromDate(data.endDate),
    registrationDeadline: Timestamp.fromDate(data.registrationDeadline),
    createdAt: Timestamp.now(),
    updatedAt: Timestamp.now(),
    createdBy: { uid: "migration", email: "migration@local.invalid" },
  });
  console.log(`CREATE ${id}`);
}
