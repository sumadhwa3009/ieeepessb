import { PARTICIPATION_MODE } from "../constants.js";
import { isEmptyValue } from "./fieldTypes.js";
import { normalizeValues, validateForm } from "./validation.js";

export function isTeamEvent(event) {
  return event?.participationMode === PARTICIPATION_MODE.TEAM;
}

export function calculatePayment(payment, members = []) {
  if (!payment?.enabled) return null;
  const ieeeMemberFee = Number(payment.ieeeMemberFee || 0);
  const nonMemberFee = Number(payment.nonMemberFee || 0);
  const breakdown = members.map((member) => ({
    ieeeMember: !!member.ieeeMember,
    amount: member.ieeeMember ? ieeeMemberFee : nonMemberFee,
  }));
  return {
    currency: payment.currency || "INR",
    ieeeMemberFee,
    nonMemberFee,
    total: breakdown.reduce((sum, item) => sum + item.amount, 0),
    breakdown,
  };
}

export function validateTeam(event, team, profileFields) {
  const errors = {};
  const members = team?.members || [];
  const name = (team?.name || "").trim();
  const max = Math.max(1, Number(event?.maxTeamMembers || 1));
  if (!name) errors.teamName = "Enter a team name.";
  if (!members.length) errors.teamMembers = "Add at least one team member.";
  if (members.length > max) errors.teamMembers = `A team can have at most ${max} members.`;
  members.forEach((member, index) => {
    const result = validateForm(profileFields, member.values || {});
    Object.entries(result.errors).forEach(([fieldId, message]) => {
      errors[`member.${index}.${fieldId}`] = message;
    });
    if (event?.payment?.enabled && member.ieeeMember && !(member.ieeeMembershipId || "").trim()) {
      errors[`member.${index}.ieeeMembershipId`] = "Enter the active IEEE Membership ID for this concession.";
    }
  });
  return { errors, isValid: Object.keys(errors).length === 0 };
}

export function normaliseTeam(team, profileFields, verifiedUser) {
  const members = (team?.members || []).map((member, index) => {
    const profile = {};
    const values = normalizeValues(profileFields, member.values || {});
    for (const field of profileFields) {
      const raw = values[field.fieldId];
      if (!isEmptyValue(raw)) profile[field.profileKey] = raw;
    }
    if (index === 0) {
      profile.email = (verifiedUser.email || "").toLowerCase();
      profile.name = profile.name || verifiedUser.displayName || "";
    }
    return {
      profile,
      ieeeMember: !!member.ieeeMember,
      ...(member.ieeeMember ? { ieeeMembershipId: member.ieeeMembershipId.trim() } : {}),
    };
  });
  return { name: (team?.name || "").trim(), memberCount: members.length, members };
}
