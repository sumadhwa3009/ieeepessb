import { ELIGIBILITY, PARTICIPATION_MODE, REGISTRATION_SOURCE } from "../constants.js";
import { fromDateTimeLocalValue, toDateTimeLocalValue } from "./dates.js";
import { defaultRegistrationFields, sortFields } from "./fields.js";
import { slugify } from "./ids.js";

/**
 * The admin form edits strings (what <input> controls hold). These helpers
 * convert between that "form" shape and the event input shape used by
 * validation + services. Kept pure so they can be unit tested.
 */

export function emptyEventForm() {
  return {
    title: "",
    slug: "",
    slugTouched: false,
    shortDescription: "",
    description: "",
    instructions: "",
    venue: "",
    bannerUrl: "",
    startDate: "",
    endDate: "",
    registrationOpensAt: "",
    registrationDeadline: "",
    eligibility: ELIGIBILITY.OPEN,
    registration: { enabled: false, source: REGISTRATION_SOURCE.INTERNAL, externalUrl: "" },
    participationMode: PARTICIPATION_MODE.INDIVIDUAL,
    maxTeamMembers: 1,
    payment: { enabled: false, currency: "INR", ieeeMemberFee: "", nonMemberFee: "" },
    registrationFields: defaultRegistrationFields(),
  };
}

export function eventToForm(event) {
  return {
    title: event.title || "",
    slug: event.id,
    slugTouched: true,
    shortDescription: event.shortDescription || "",
    description: event.description || "",
    instructions: event.instructions || "",
    venue: event.venue || "",
    bannerUrl: event.bannerUrl || "",
    startDate: toDateTimeLocalValue(event.startDate),
    endDate: toDateTimeLocalValue(event.endDate),
    registrationOpensAt: toDateTimeLocalValue(event.registrationOpensAt),
    registrationDeadline: toDateTimeLocalValue(event.registrationDeadline),
    eligibility: event.eligibility || ELIGIBILITY.OPEN,
    // Events created before this setting existed were all managed internally.
    registration: {
      enabled: event.registration?.enabled ?? true,
      source: event.registration?.source || REGISTRATION_SOURCE.INTERNAL,
      externalUrl: event.registration?.externalUrl || "",
    },
    participationMode: event.participationMode || PARTICIPATION_MODE.INDIVIDUAL,
    maxTeamMembers: event.maxTeamMembers || 1,
    payment: {
      enabled: !!event.payment?.enabled,
      currency: event.payment?.currency || "INR",
      ieeeMemberFee: event.payment?.ieeeMemberFee ?? "",
      nonMemberFee: event.payment?.nonMemberFee ?? "",
    },
    registrationFields: sortFields(event.registrationFields || []),
  };
}

export function formToEventInput(form, status) {
  return {
    title: form.title,
    slug: form.slug,
    shortDescription: form.shortDescription,
    description: form.description,
    instructions: form.instructions,
    venue: form.venue,
    bannerUrl: form.bannerUrl,
    startDate: fromDateTimeLocalValue(form.startDate),
    endDate: fromDateTimeLocalValue(form.endDate),
    registrationOpensAt: fromDateTimeLocalValue(form.registrationOpensAt),
    registrationDeadline: fromDateTimeLocalValue(form.registrationDeadline),
    eligibility: form.eligibility,
    registration: {
      enabled: !!form.registration?.enabled,
      source: form.registration?.source || REGISTRATION_SOURCE.INTERNAL,
      externalUrl: (form.registration?.externalUrl || "").trim(),
    },
    participationMode: form.participationMode,
    maxTeamMembers: Number(form.maxTeamMembers),
    payment: {
      enabled: !!form.payment?.enabled,
      currency: form.payment?.currency || "INR",
      ieeeMemberFee: Number(form.payment?.ieeeMemberFee || 0),
      nonMemberFee: Number(form.payment?.nonMemberFee || 0),
    },
    registrationFields: form.registrationFields,
    ...(status ? { status } : {}),
  };
}

/** Title edits auto-fill the slug until the admin edits the slug themselves. */
export function applyTitleChange(form, title) {
  return {
    ...form,
    title,
    slug: form.slugTouched ? form.slug : slugify(title),
  };
}
