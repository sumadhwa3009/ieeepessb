import { uploadImageToCloudinary } from "./cloudinaryUploadService.js";

/**
 * Upload one registration image through the existing PES Cloudinary preset.
 * The returned metadata, never the File object, is stored in Firestore.
 */
export async function uploadRegistrationImage({ file }) {
  if (!(file instanceof File)) return file;
  return uploadImageToCloudinary(file);
}

export async function uploadRegistrationImages({ fields, values }) {
  const next = { ...values };
  for (const field of fields) {
    if (field.type === "image" && next[field.fieldId] instanceof File) {
      next[field.fieldId] = await uploadRegistrationImage({ file: next[field.fieldId] });
    }
  }
  return next;
}
