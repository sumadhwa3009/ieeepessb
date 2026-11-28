import { createCustomField, createProfileField } from "../lib/fields.js";

export const HOUR = 3600 * 1000;

export function makeEvent(overrides = {}) {
  const now = Date.now();
  return {
    id: "killswitch-2",
    title: "KillSwitch 2.0",
    status: "REGISTRATION_OPEN",
    isPublic: true,
    eligibility: "OPEN",
    venue: "Seminar Hall",
    startDate: new Date(now + 48 * HOUR),
    endDate: new Date(now + 50 * HOUR),
    registrationOpensAt: null,
    registrationDeadline: new Date(now + 24 * HOUR),
    registrationFields: [
      createProfileField("name", { order: 0 }),
      createProfileField("email", { order: 1 }),
      createProfileField("usn", { order: 2, required: false }),
      { ...createCustomField("text", "Team Name", []), required: true, order: 3 },
      { ...createCustomField("number", "Team Size", ["team_name"]), required: true, validation: { min: 1, max: 4, integer: true }, order: 4 },
      { ...createCustomField("select", "Experience", ["team_name", "team_size"]), options: ["Beginner", "Advanced"], order: 5 },
    ],
    ...overrides,
  };
}
