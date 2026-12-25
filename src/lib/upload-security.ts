import {
  ALLOWED_IMAGE_MIME_TYPES,
  MAX_FILE_SIZE_BYTES,
} from "@/lib/constants";

export interface ValidatedImage {
  mimeType: (typeof ALLOWED_IMAGE_MIME_TYPES)[number];
  ext: "jpg" | "png" | "webp";
}

/**
 * Inspects file magic bytes (not just client Content-Type or filename)
 * to ensure uploaded files are genuinely JPEG, PNG, or WebP images.
 */
export function detectImageMime(buffer: Buffer): ValidatedImage | null {
  if (buffer.length < 12) return null;

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { mimeType: "image/jpeg", ext: "jpg" };
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return { mimeType: "image/png", ext: "png" };
  }

  // WebP: RIFF....WEBP
  if (
    buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
    buffer.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return { mimeType: "image/webp", ext: "webp" };
  }

  return null;
}

export function validateImageUpload(
  file: File,
  buffer: Buffer
): { ok: true; detected: ValidatedImage } | { ok: false; error: string } {
  if (file.size === 0 || buffer.length === 0) {
    return { ok: false, error: "Uploaded file is empty." };
  }
  if (file.size > MAX_FILE_SIZE_BYTES || buffer.length > MAX_FILE_SIZE_BYTES) {
    return { ok: false, error: "Image exceeds the 5 MB file size limit." };
  }
  if (
    !ALLOWED_IMAGE_MIME_TYPES.includes(
      file.type as (typeof ALLOWED_IMAGE_MIME_TYPES)[number]
    )
  ) {
    return {
      ok: false,
      error: "Only JPEG, PNG, and WebP images are permitted.",
    };
  }
  const detected = detectImageMime(buffer);
  if (!detected) {
    return {
      ok: false,
      error: "File content does not match a valid JPEG, PNG, or WebP image.",
    };
  }
  return { ok: true, detected };
}
