import fs from "node:fs/promises";
import path from "node:path";
import { nanoid } from "nanoid";
import {
  REQUEST_IMAGE_ALLOWED_MIME_TYPES,
  REQUEST_IMAGE_MAX_BYTES,
  type RequestImageMimeType,
} from "@shared/request-images";

const JPEG_SIGNATURE = Buffer.from([0xff, 0xd8, 0xff]);
const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const RIFF_SIGNATURE = Buffer.from([0x52, 0x49, 0x46, 0x46]);
const WEBP_SIGNATURE = Buffer.from([0x57, 0x45, 0x42, 0x50]);

function getUploadsRoot() {
  return path.resolve(import.meta.dirname, "..", "uploads");
}

export function getRequestUploadsRoot() {
  return path.resolve(getUploadsRoot(), "request-images");
}

function getPublicUrl(storageKey: string) {
  return `/uploads/${storageKey.replace(/\\/g, "/")}`;
}

function getExtensionForMimeType(mimeType: RequestImageMimeType) {
  switch (mimeType) {
    case "image/jpeg":
      return "jpg";
    case "image/png":
      return "png";
    case "image/webp":
      return "webp";
  }
}

function stripDataUrlPrefix(input: string) {
  const match = input.match(/^data:.*?;base64,(.*)$/);
  return match ? match[1] : input;
}

export function detectImageMimeType(buffer: Buffer): RequestImageMimeType | null {
  if (buffer.subarray(0, JPEG_SIGNATURE.length).equals(JPEG_SIGNATURE)) {
    return "image/jpeg";
  }

  if (buffer.subarray(0, PNG_SIGNATURE.length).equals(PNG_SIGNATURE)) {
    return "image/png";
  }

  if (
    buffer.subarray(0, RIFF_SIGNATURE.length).equals(RIFF_SIGNATURE) &&
    buffer.subarray(8, 12).equals(WEBP_SIGNATURE)
  ) {
    return "image/webp";
  }

  return null;
}

export function decodeAndValidateRequestImage(base64Content: string) {
  const normalizedBase64 = stripDataUrlPrefix(base64Content);
  const buffer = Buffer.from(normalizedBase64, "base64");

  if (buffer.byteLength === 0) {
    throw new Error("Image payload is empty");
  }

  if (buffer.byteLength > REQUEST_IMAGE_MAX_BYTES) {
    throw new Error("Image exceeds maximum size");
  }

  const mimeType = detectImageMimeType(buffer);
  if (!mimeType || !REQUEST_IMAGE_ALLOWED_MIME_TYPES.includes(mimeType)) {
    throw new Error("Unsupported image type");
  }

  return {
    buffer,
    mimeType,
    sizeBytes: buffer.byteLength,
  };
}

export async function storeRequestImageUpload(input: {
  base64Content: string;
  originalName?: string;
}) {
  const { buffer, mimeType, sizeBytes } = decodeAndValidateRequestImage(input.base64Content);
  const uploadToken = nanoid(24);
  const fileName = `${uploadToken}.${getExtensionForMimeType(mimeType)}`;
  const storageKey = path.join("request-images", "temp", fileName);
  const fullPath = path.resolve(getUploadsRoot(), storageKey);

  await fs.mkdir(path.dirname(fullPath), { recursive: true });
  await fs.writeFile(fullPath, buffer);

  return {
    uploadToken,
    storageKey,
    url: getPublicUrl(storageKey),
    mimeType,
    sizeBytes,
    originalName: input.originalName?.slice(0, 255),
  };
}

export async function moveRequestImageToAttached(storageKey: string, requestId: number, sortOrder: number) {
  const extension = path.extname(storageKey);
  const nextStorageKey = path.join(
    "request-images",
    "attached",
    String(requestId),
    `${String(sortOrder).padStart(2, "0")}-${nanoid(10)}${extension}`
  );
  const currentPath = path.resolve(getUploadsRoot(), storageKey);
  const nextPath = path.resolve(getUploadsRoot(), nextStorageKey);

  await fs.mkdir(path.dirname(nextPath), { recursive: true });
  await fs.rename(currentPath, nextPath);

  return {
    storageKey: nextStorageKey,
    url: getPublicUrl(nextStorageKey),
  };
}
