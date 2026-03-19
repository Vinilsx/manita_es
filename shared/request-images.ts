export const REQUEST_IMAGE_MAX_COUNT = 10;
export const REQUEST_IMAGE_MAX_BYTES = 8 * 1024 * 1024;
export const REQUEST_IMAGE_MAX_TOTAL_BYTES = 40 * 1024 * 1024;
export const REQUEST_IMAGE_ALLOWED_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

export type RequestImageMimeType =
  (typeof REQUEST_IMAGE_ALLOWED_MIME_TYPES)[number];
