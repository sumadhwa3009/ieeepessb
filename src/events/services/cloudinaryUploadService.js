import { LIMITS } from "../constants.js";

// Reuses the existing unsigned upload configuration already used by the
// membership-registration page. These values are public upload identifiers,
// not Cloudinary API secrets.
const CLOUD_NAME = "pes-ieee-bmsit";
const UPLOAD_PRESET = "pes_members";
const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

export function assertAllowedImage(file) {
  if (!(file instanceof File)) throw new Error("Choose an image file.");
  if (!ALLOWED_TYPES.has(file.type)) throw new Error("Only PNG, JPEG, and WebP images are allowed.");
  if (file.size > LIMITS.IMAGE_MAX_BYTES) throw new Error("Image must be 5 MB or smaller.");
}

/** Uploads a browser File and returns only the stable, safe metadata to store. */
export async function uploadImageToCloudinary(file) {
  assertAllowedImage(file);
  const body = new FormData();
  body.append("file", file);
  body.append("upload_preset", UPLOAD_PRESET);

  const response = await fetch(`https://api.cloudinary.com/v1_1/${CLOUD_NAME}/image/upload`, {
    method: "POST",
    body,
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok || !result.secure_url) {
    throw new Error(result.error?.message || "Image upload failed. Please try again.");
  }

  return {
    name: file.name,
    url: result.secure_url,
    publicId: result.public_id || "",
    contentType: file.type,
    size: file.size,
  };
}
