import { beforeEach, describe, expect, it, vi } from "vitest";
import { makeEvent, HOUR } from "./fixtures.js";

// ---- in-memory Firestore fake that mimics the rules: create-only, no overwrite ----
const store = new Map();
let commitHook = null;

vi.mock("../services/firebaseClient.js", () => ({ db: {}, auth: {} }));
vi.mock("firebase/firestore", () => ({
  doc: (_db, col, id) => ({ path: `${col}/${id}`, id }),
  collection: (_db, col) => ({ col }),
  query: (...a) => a,
  where: (...a) => a,
  orderBy: (...a) => a,
  limit: (...a) => a,
  startAfter: (...a) => a,
  serverTimestamp: () => new Date(),
  Timestamp: { fromDate: (d) => d },
  getCountFromServer: vi.fn(),
  getDocs: vi.fn(),
  getDoc: async (ref) => {
    const data = store.get(ref.path);
    return { exists: () => data !== undefined, data: () => data, id: ref.id };
  },
  writeBatch: () => {
    const ops = [];
    return {
      set: (ref, data, opts) => ops.push({ ref, data, opts }),
      commit: async () => {
        if (commitHook) await commitHook(ops);
        for (const op of ops) {
          if (op.ref.path.startsWith("eventRegistrations/") && store.has(op.ref.path)) {
            throw Object.assign(new Error("denied"), { code: "permission-denied" });
          }
        }
        for (const op of ops) store.set(op.ref.path, { ...(op.opts?.merge ? store.get(op.ref.path) : {}), ...op.data });
      },
    };
  },
}));

const { submitRegistration } = await import("../services/eventRegistrationService.js");

const user = { uid: "u1", email: "Asha@Example.com", displayName: "Asha" };
const goodValues = { name: "Asha Rao", email: "asha@example.com", usn: "", team_name: "Volt", team_size: "3", experience: "Advanced" };
const run = (over = {}) => submitRegistration({ event: makeEvent(), user, participantType: "EXTERNAL", values: goodValues, ...over });

beforeEach(() => {
  store.clear();
  commitHook = null;
});

describe("submitRegistration", () => {
  it("creates one registration with a deterministic id and a verified-email snapshot", async () => {
    const { registration, alreadyRegistered } = await run();
    expect(alreadyRegistered).toBe(false);
    const saved = store.get("eventRegistrations/killswitch-2_u1");
    expect(saved).toBeTruthy();
    expect(saved.profileSnapshot.email).toBe("asha@example.com"); // from auth, lowercased
    expect(saved.responses).toEqual({ team_name: "Volt", team_size: 3, experience: "Advanced" });
    expect(saved.referenceNumber).toMatch(/^PES-/);
    expect(registration.referenceNumber).toBe(saved.referenceNumber);
  });

  it("ignores a forged email in form values", async () => {
    await run({ values: { ...goodValues, email: "someone-else@x.com" } });
    expect(store.get("eventRegistrations/killswitch-2_u1").profileSnapshot.email).toBe("asha@example.com");
  });

  it("is idempotent: a second attempt returns the existing registration, never a duplicate", async () => {
    const first = await run();
    const second = await run();
    expect(second.alreadyRegistered).toBe(true);
    expect(second.registration.referenceNumber).toBe(first.registration.referenceNumber);
    expect([...store.keys()].filter((k) => k.startsWith("eventRegistrations/"))).toHaveLength(1);
  });

  it("collapses simultaneous double-clicks into a single write", async () => {
    let commits = 0;
    commitHook = async () => { commits++; await new Promise((r) => setTimeout(r, 10)); };
    const [a, b] = await Promise.all([run(), run()]);
    expect(commits).toBe(1);
    expect(a.registration.id).toBe(b.registration.id);
  });

  it("treats a lost response after a successful write as success (retry after network failure)", async () => {
    commitHook = async (ops) => {
      for (const op of ops) store.set(op.ref.path, { ...op.data }); // the write landed...
      throw Object.assign(new Error("offline"), { code: "unavailable" }); // ...but the ack was lost
    };
    const res = await run();
    expect(res.alreadyRegistered).toBe(true);
  });

  it("rejects after the deadline without writing", async () => {
    const event = makeEvent({ registrationDeadline: new Date(Date.now() - HOUR) });
    await expect(run({ event })).rejects.toMatchObject({ code: "DEADLINE_PASSED" });
    expect(store.size).toBe(0);
  });

  it("rejects closed / not-yet-open events and members-only for externals", async () => {
    await expect(run({ event: makeEvent({ status: "REGISTRATION_CLOSED" }) })).rejects.toMatchObject({ code: "REGISTRATION_CLOSED" });
    await expect(run({ event: makeEvent({ status: "PUBLISHED" }) })).rejects.toMatchObject({ code: "REGISTRATION_CLOSED" });
    await expect(run({ event: makeEvent({ eligibility: "PES_MEMBERS_ONLY" }) })).rejects.toMatchObject({ code: "NOT_ELIGIBLE" });
    expect(store.size).toBe(0);
  });

  it("allows PES members on members-only events", async () => {
    await run({ event: makeEvent({ eligibility: "PES_MEMBERS_ONLY" }), participantType: "PES_MEMBER" });
    expect(store.has("eventRegistrations/killswitch-2_u1")).toBe(true);
  });

  it("returns field errors for invalid input and writes nothing", async () => {
    const err = await run({ values: { ...goodValues, team_name: "", team_size: "10" } }).catch((e) => e);
    expect(err.code).toBe("VALIDATION");
    expect(Object.keys(err.details.errors).sort()).toEqual(["team_name", "team_size"]);
    expect(store.size).toBe(0);
  });

  it("explains a server-side rejection when the event closed after the page loaded", async () => {
    store.set("events/killswitch-2", { ...makeEvent({ status: "REGISTRATION_CLOSED" }), startDate: new Date(), endDate: new Date(), registrationDeadline: new Date(), registrationFields: [] });
    commitHook = async () => { throw Object.assign(new Error("denied"), { code: "permission-denied" }); };
    await expect(run()).rejects.toMatchObject({ code: "REGISTRATION_CLOSED" });
  });

  it("saves the reusable profile only for external participants", async () => {
    await run({ participantType: "EXTERNAL" });
    expect(store.has("participantProfiles/u1")).toBe(true);
    store.clear();
    await run({ participantType: "PES_MEMBER" });
    expect(store.has("participantProfiles/u1")).toBe(false);
  });
});
