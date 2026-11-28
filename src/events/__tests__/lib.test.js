import { describe, expect, it } from "vitest";
import { makeEvent, HOUR } from "./fixtures.js";
import { FIELD_TYPE_LIST } from "../lib/fieldTypes.js";
import { validateFieldValue, validateForm, validateFieldDefinition, validateEventInput, validateFieldList, normalizeValues } from "../lib/validation.js";
import { createCustomField, createProfileField, defaultRegistrationFields } from "../lib/fields.js";
import { fieldIdFromLabel, referenceNumber, registrationId, slugify, validateSlug } from "../lib/ids.js";
import { canTransition, getAvailableTransitions, getRegistrationState, REG_STATE, validateTransition } from "../lib/lifecycle.js";
import { buildAttendanceCsv, buildRegistrationsCsv, sanitizeCsvCell, toCsv } from "../lib/csv.js";
import { filterRegistrations } from "../lib/registrationFilters.js";
import { applyTitleChange, emptyEventForm, eventToForm, formToEventInput } from "../lib/eventForm.js";

const f = (type, extra = {}) => ({ fieldId: "x", label: "X", type, required: true, options: [], validation: {}, ...extra });

describe("field type validation", () => {
  it("supports all required field types", () => {
    const ids = FIELD_TYPE_LIST.map((t) => t.id);
    for (const t of ["text", "textarea", "email", "phone", "number", "select", "radio", "checkbox", "date", "time", "yesno", "url"]) {
      expect(ids).toContain(t);
    }
  });

  it("enforces required vs optional", () => {
    expect(validateFieldValue(f("text"), "")).toMatch(/required/i);
    expect(validateFieldValue(f("text"), "   ")).toMatch(/required/i);
    expect(validateFieldValue(f("text", { required: false }), "")).toBeNull();
    expect(validateFieldValue(f("checkbox", { options: ["a"] }), [])).toMatch(/required/i);
    expect(validateFieldValue(f("yesno"), null)).toMatch(/required/i);
    expect(validateFieldValue(f("yesno"), false)).toBeNull(); // "No" is an answer
  });

  it("validates text length and pattern", () => {
    const field = f("text", { validation: { minLength: 3, maxLength: 5, pattern: "^[a-z]+$", patternMessage: "letters" } });
    expect(validateFieldValue(field, "ab")).toMatch(/at least 3/);
    expect(validateFieldValue(field, "abcdef")).toMatch(/at most 5/);
    expect(validateFieldValue(field, "ab1de")).toBe("letters");
    expect(validateFieldValue(field, "abcd")).toBeNull();
  });

  it("validates email, phone, url", () => {
    expect(validateFieldValue(f("email"), "nope")).toBeTruthy();
    expect(validateFieldValue(f("email"), "a@b.co")).toBeNull();
    expect(validateFieldValue(f("phone"), "12ab")).toBeTruthy();
    expect(validateFieldValue(f("phone"), "+91 98765-43210")).toBeNull();
    expect(validateFieldValue(f("url"), "javascript:alert(1)")).toMatch(/http/);
    expect(validateFieldValue(f("url"), "https://ieee.org")).toBeNull();
  });

  it("validates numbers incl. min/max/integer", () => {
    const field = f("number", { validation: { min: 1, max: 4, integer: true } });
    expect(validateFieldValue(field, "abc")).toBeTruthy();
    expect(validateFieldValue(field, "0")).toMatch(/at least 1/);
    expect(validateFieldValue(field, "5")).toMatch(/at most 4/);
    expect(validateFieldValue(field, "2.5")).toMatch(/whole/);
    expect(validateFieldValue(field, "3")).toBeNull();
  });

  it("validates choices, checkboxes, dates and times", () => {
    expect(validateFieldValue(f("select", { options: ["A", "B"] }), "C")).toBeTruthy();
    expect(validateFieldValue(f("radio", { options: ["A", "B"] }), "A")).toBeNull();
    const cb = f("checkbox", { options: ["A", "B", "C"], validation: { min: 1, max: 2 } });
    expect(validateFieldValue(cb, ["A", "B", "C"])).toMatch(/at most 2/);
    expect(validateFieldValue(cb, ["Z"])).toBeTruthy();
    expect(validateFieldValue(cb, ["A"])).toBeNull();
    expect(validateFieldValue(f("date"), "2026-02-30")).toBeTruthy();
    expect(validateFieldValue(f("date"), "2026-02-28")).toBeNull();
    expect(validateFieldValue(f("time"), "25:00")).toBeTruthy();
    expect(validateFieldValue(f("time"), "09:30")).toBeNull();
  });
});

describe("form validation", () => {
  it("reports every invalid field and drops empty answers when normalising", () => {
    const event = makeEvent();
    const { errors, isValid } = validateForm(event.registrationFields, { name: "A", email: "bad", team_name: "", team_size: "9" });
    expect(isValid).toBe(false);
    expect(Object.keys(errors).sort()).toEqual(["email", "name", "team_name", "team_size"]);
    const ok = { name: "Asha", email: "a@b.co", usn: "", team_name: "Volt", team_size: "3", experience: "" };
    expect(validateForm(event.registrationFields, ok).isValid).toBe(true);
    const n = normalizeValues(event.registrationFields, ok);
    expect(n).toEqual({ name: "Asha", email: "a@b.co", team_name: "Volt", team_size: 3 });
  });
});

describe("field definitions & event input (admin)", () => {
  it("rejects bad definitions", () => {
    expect(validateFieldDefinition({ ...createCustomField("select", "Pick"), options: ["a"] }).options).toBeTruthy();
    expect(validateFieldDefinition({ ...createCustomField("select", "Pick"), options: ["a", "a"] }).options).toMatch(/unique/);
    expect(validateFieldDefinition({ ...createCustomField("text", "T"), validation: { pattern: "(" } }).pattern).toBeTruthy();
    expect(validateFieldDefinition({ ...createCustomField("text", "T"), validation: { minLength: 9, maxLength: 3 } }).maxLength).toBeTruthy();
    expect(validateFieldDefinition({ ...createCustomField("text", " "), label: " " }).label).toBeTruthy();
  });

  it("requires unique ids and mandatory profile fields", () => {
    const dup = [...defaultRegistrationFields(), createCustomField("text", "A", []), createCustomField("text", "A", [])];
    expect(Object.keys(validateFieldList(dup).byIndex).length).toBeGreaterThan(0);
    expect(validateFieldList([createProfileField("name")]).list).toMatch(/mandatory/);
  });

  it("validates event dates and slug", () => {
    const base = formToEventInput({ ...emptyEventForm(), title: "Power Byte", slug: "power-byte", venue: "Lab", startDate: "2026-11-02T10:00", endDate: "2026-11-02T16:00", registrationDeadline: "2026-11-01T10:00" });
    expect(validateEventInput(base, { isNew: true })).toEqual({});
    expect(validateEventInput({ ...base, registrationDeadline: new Date("2026-11-03T10:00") }).registrationDeadline).toBeTruthy();
    expect(validateEventInput({ ...base, endDate: new Date("2026-11-02T09:00") }).endDate).toBeTruthy();
    expect(validateEventInput({ ...base, slug: "Bad Slug" }, { isNew: true }).slug).toBeTruthy();
    expect(validateEventInput({ ...base, slug: "registrations" }, { isNew: true }).slug).toMatch(/reserved/);
  });

  it("round-trips an event through the admin form", () => {
    const e = makeEvent();
    const input = formToEventInput(eventToForm(e));
    expect(input.title).toBe(e.title);
    expect(applyTitleChange(emptyEventForm(), "Power Byte 2.0").slug).toBe("power-byte-2.0");
  });
});

describe("ids", () => {
  it("builds a deterministic registration id and reference", () => {
    expect(registrationId("ev", "u1")).toBe("ev_u1");
    expect(registrationId("ev", "u1")).toBe(registrationId("ev", "u1"));
    expect(registrationId("ev", "u2")).not.toBe(registrationId("ev", "u1"));
    expect(referenceNumber("ev_u1")).toMatch(/^PES-[0-9A-Z]{4}-[0-9A-Z]{4}$/);
    expect(referenceNumber("ev_u1")).toBe(referenceNumber("ev_u1"));
  });
  it("slugs and field ids", () => {
    expect(slugify("  KillSwitch 2.0!  ")).toBe("killswitch-2.0");
    expect(validateSlug("killswitch2.0")).toBeNull();
    expect(validateSlug("a_b")).toBeTruthy();
    expect(fieldIdFromLabel("Team Size")).toBe("team_size");
    expect(fieldIdFromLabel("Team Size", ["team_size"])).toBe("team_size_2");
    expect(fieldIdFromLabel("123")).toMatch(/^[a-z]/);
  });
});

describe("lifecycle", () => {
  it("only allows the defined transitions", () => {
    expect(canTransition("DRAFT", "PUBLISHED")).toBe(true);
    expect(canTransition("DRAFT", "REGISTRATION_OPEN")).toBe(false);
    expect(canTransition("COMPLETED", "REGISTRATION_OPEN")).toBe(false);
    expect(canTransition("REGISTRATION_CLOSED", "REGISTRATION_OPEN")).toBe(true);
  });
  it("blocks opening registration after the deadline", () => {
    const past = makeEvent({ status: "PUBLISHED", registrationDeadline: new Date(Date.now() - HOUR) });
    expect(validateTransition(past, "REGISTRATION_OPEN")).toMatch(/deadline/);
    expect(getAvailableTransitions(past).find((t) => t.to === "REGISTRATION_OPEN").blockedReason).toBeTruthy();
    expect(validateTransition(makeEvent({ status: "PUBLISHED" }), "REGISTRATION_OPEN")).toBeNull();
  });
});

describe("registration state", () => {
  const now = new Date();
  it("open", () => expect(getRegistrationState(makeEvent(), { now }).code).toBe(REG_STATE.OPEN));
  it("deadline passed", () => {
    const e = makeEvent({ registrationDeadline: new Date(now.getTime() - 1) });
    const s = getRegistrationState(e, { now });
    expect(s.code).toBe(REG_STATE.DEADLINE_PASSED);
    expect(s.canRegister).toBe(false);
  });
  it("closed / not yet open / completed / draft", () => {
    expect(getRegistrationState(makeEvent({ status: "REGISTRATION_CLOSED" }), { now }).code).toBe(REG_STATE.CLOSED);
    expect(getRegistrationState(makeEvent({ status: "PUBLISHED" }), { now }).code).toBe(REG_STATE.NOT_YET_OPEN);
    expect(getRegistrationState(makeEvent({ registrationOpensAt: new Date(now.getTime() + HOUR) }), { now }).code).toBe(REG_STATE.NOT_YET_OPEN);
    expect(getRegistrationState(makeEvent({ status: "COMPLETED" }), { now }).code).toBe(REG_STATE.COMPLETED);
    expect(getRegistrationState(makeEvent({ status: "DRAFT" }), { now }).code).toBe(REG_STATE.UNAVAILABLE);
  });
  it("already registered wins; members-only blocks externals", () => {
    expect(getRegistrationState(makeEvent(), { now, registration: { status: "REGISTERED" } }).code).toBe(REG_STATE.ALREADY_REGISTERED);
    const mo = makeEvent({ eligibility: "PES_MEMBERS_ONLY" });
    expect(getRegistrationState(mo, { now, participantType: "EXTERNAL" }).code).toBe(REG_STATE.NOT_ELIGIBLE);
    expect(getRegistrationState(mo, { now, participantType: "PES_MEMBER" }).code).toBe(REG_STATE.OPEN);
  });
});

describe("csv & filters", () => {
  it("neutralises formula injection and quotes cells", () => {
    expect(sanitizeCsvCell("=1+1")).toBe("'=1+1");
    expect(sanitizeCsvCell("@x")).toBe("'@x");
    expect(toCsv(["a"], [['he said "hi", ok']])).toBe('a\r\n"he said ""hi"", ok"');
  });
  it("exports profile + responses and keeps answers of removed fields", () => {
    const e = makeEvent();
    const regs = [{ referenceNumber: "PES-1", status: "REGISTERED", participantType: "EXTERNAL", registeredAt: new Date(), profileSnapshot: { name: "=cmd", email: "a@b.co" }, responses: { team_name: "Volt", old_q: "legacy" } }];
    const csv = buildRegistrationsCsv(e, regs);
    expect(csv).toContain("Team Name");
    expect(csv).toContain("old_q (removed field)");
    expect(csv).toContain("'=cmd");
    expect(csv).toContain("legacy");
  });
  it("keeps every configured field, disambiguates duplicate labels, and adds attendance only to its report", () => {
    const e = makeEvent({ registrationFields: [
      createProfileField("name", { order: 0 }),
      { ...createCustomField("checkbox", "Preference", []), options: ["A", "B"], order: 1 },
      { ...createCustomField("yesno", "Preference", ["preference"]), order: 2 },
    ] });
    const regs = [{
      referenceNumber: "PES-ABCD-1234", status: "REGISTERED", participantType: "EXTERNAL", registeredAt: new Date(),
      attendanceStatus: "PRESENT", checkedInAt: new Date(), checkedInBy: { email: "admin@example.com" },
      profileSnapshot: { name: "Asha" }, responses: { preference: ["A", "B"], preference_2: false },
    }];
    const registrationCsv = buildRegistrationsCsv(e, regs);
    const attendanceCsv = buildAttendanceCsv(e, regs);
    expect(registrationCsv).toContain("Preference,Preference (2)");
    expect(registrationCsv).toContain('"A, B",No');
    expect(registrationCsv).not.toContain("Attendance Status");
    expect(attendanceCsv).toContain("Attendance Status");
    expect(attendanceCsv).toContain("PRESENT");
  });
  it("filters by text and participant type", () => {
    const regs = [
      { id: "1", participantType: "PES_MEMBER", registeredAt: new Date(1), profileSnapshot: { name: "Asha", email: "a@x.in" } },
      { id: "2", participantType: "EXTERNAL", registeredAt: new Date(2), profileSnapshot: { name: "Ravi", email: "r@y.in", usn: "1AB23" } },
    ];
    expect(filterRegistrations(regs, { search: "1ab" }).map((r) => r.id)).toEqual(["2"]);
    expect(filterRegistrations(regs, { participantType: "PES_MEMBER" }).map((r) => r.id)).toEqual(["1"]);
    expect(filterRegistrations(regs, { sort: "oldest" }).map((r) => r.id)).toEqual(["1", "2"]);
  });
});
