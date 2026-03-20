import { describe, expect, it } from "vitest";
import {
  assertCreateRequestRateLimit,
  assertUploadImageRateLimit,
  getClientIp,
  resetRequestRateLimiters,
} from "./request-rate-limit";
import type { TrpcContext } from "./_core/context";

function makeReq(overrides: Partial<TrpcContext["req"]> = {}): TrpcContext["req"] {
  return {
    headers: {},
    socket: { remoteAddress: "127.0.0.1" },
    ...overrides,
  } as TrpcContext["req"];
}

describe("request rate limit", () => {
  it("uses x-forwarded-for as the client ip when present", () => {
    const ip = getClientIp(makeReq({ headers: { "x-forwarded-for": "203.0.113.10, 10.0.0.1" } }));
    expect(ip).toBe("203.0.113.10");
  });

  it("limits repeated request creation attempts from the same IP", () => {
    resetRequestRateLimiters();
    const req = makeReq({ ip: "198.51.100.10" });

    for (let index = 0; index < 5; index += 1) {
      expect(() => assertCreateRequestRateLimit(req)).not.toThrow();
    }

    expect(() => assertCreateRequestRateLimit(req)).toThrow("Demasiadas solicitudes");
    resetRequestRateLimiters();
  });

  it("limits repeated image uploads from the same IP", () => {
    resetRequestRateLimiters();
    const req = makeReq({ ip: "198.51.100.20" });

    for (let index = 0; index < 20; index += 1) {
      expect(() => assertUploadImageRateLimit(req)).not.toThrow();
    }

    expect(() => assertUploadImageRateLimit(req)).toThrow("Demasiadas solicitudes");
    resetRequestRateLimiters();
  });
});
