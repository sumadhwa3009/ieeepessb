/**
 * Module configuration. Everything here is non-secret (Firebase web config is
 * public by design; security comes from Firestore rules).
 */

export const EVENTS_BASE_PATH = "/events";
export const ADMIN_BASE_PATH = "/admin/events";

export const SITE_NAME = "IEEE PES BMSIT&M";

/** Absolute site origin used for canonical / Open Graph URLs. */
export const SITE_ORIGIN =
  import.meta.env?.VITE_SITE_ORIGIN || "https://ieee-pes-sb.web.app";

export const paths = Object.freeze({
  list: () => `${EVENTS_BASE_PATH}/registrations`,
  event: (slug) => `${EVENTS_BASE_PATH}/${slug}`,
  register: (slug) => `${EVENTS_BASE_PATH}/${slug}/register`,
  success: (slug) => `${EVENTS_BASE_PATH}/${slug}/registration-success`,
  adminList: () => ADMIN_BASE_PATH,
  adminNew: () => `${ADMIN_BASE_PATH}/create`,
  adminEdit: (id) => `${ADMIN_BASE_PATH}/${id}/edit`,
  adminRegistrations: (id) => `${ADMIN_BASE_PATH}/${id}/registrations`,
});
