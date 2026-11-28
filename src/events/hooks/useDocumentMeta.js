import { useEffect } from "react";
import { SITE_NAME, SITE_ORIGIN } from "../config.js";

function setMeta(attr, key, content) {
  let el = document.head.querySelector(`meta[${attr}="${key}"]`);
  const created = !el;
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  const previous = el.getAttribute("content");
  el.setAttribute("content", content);
  return () => {
    if (created) el.remove();
    else if (previous !== null) el.setAttribute("content", previous);
  };
}

/**
 * Per-page <title>, description, Open Graph tags and (for private pages) noindex.
 * Restores previous values on unmount so other pages are unaffected.
 *
 * Limitation: this is client-side. Crawlers that don't run JavaScript (some social
 * preview bots) will see the site's default tags from index.html.
 */
export function useDocumentMeta({ title, description, image, path, noindex = false }) {
  useEffect(() => {
    const previousTitle = document.title;
    const fullTitle = title ? `${title} | ${SITE_NAME}` : SITE_NAME;
    document.title = fullTitle;

    const cleanups = [];
    if (description) {
      cleanups.push(setMeta("name", "description", description));
      cleanups.push(setMeta("property", "og:description", description));
      cleanups.push(setMeta("name", "twitter:description", description));
    }
    cleanups.push(setMeta("property", "og:title", fullTitle));
    cleanups.push(setMeta("name", "twitter:title", fullTitle));
    cleanups.push(setMeta("property", "og:type", "website"));
    if (image) {
      cleanups.push(setMeta("property", "og:image", image));
      cleanups.push(setMeta("name", "twitter:image", image));
    }
    if (path) cleanups.push(setMeta("property", "og:url", `${SITE_ORIGIN}${path}`));
    cleanups.push(setMeta("name", "robots", noindex ? "noindex, nofollow" : "index, follow"));

    return () => {
      document.title = previousTitle;
      cleanups.forEach((fn) => fn());
    };
  }, [title, description, image, path, noindex]);
}
