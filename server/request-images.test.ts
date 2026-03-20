import { describe, expect, it } from "vitest";
import { REQUEST_IMAGE_MAX_BYTES } from "@shared/request-images";
import { decodeAndValidateRequestImage, detectImageMimeType } from "./request-images";

const pngBase64 = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO7ZQ1cAAAAASUVORK5CYII=";
const fakeTextBase64 = Buffer.from("hello world", "utf8").toString("base64");

describe("request image helpers", () => {
  it("detects a valid png payload", () => {
    const buffer = Buffer.from(pngBase64, "base64");
    expect(detectImageMimeType(buffer)).toBe("image/png");
  });

  it("validates png uploads and returns metadata", () => {
    const result = decodeAndValidateRequestImage(pngBase64);

    expect(result.mimeType).toBe("image/png");
    expect(result.sizeBytes).toBeGreaterThan(0);
  });

  it("rejects non-image payloads", () => {
    expect(() => decodeAndValidateRequestImage(fakeTextBase64)).toThrow("Unsupported image type");
  });

  it("rejects payloads above the max image size", () => {
    const oversizedBase64 = Buffer.alloc(REQUEST_IMAGE_MAX_BYTES + 1, 1).toString("base64");

    expect(() => decodeAndValidateRequestImage(oversizedBase64)).toThrow("Image exceeds maximum size");
  });
});
