import { describe, expect, it } from "vitest";
import type { Request } from "express";
import { getSessionCookieOptions } from "./_core/cookies";

function makeReq(protocol: "http" | "https", forwardedProto?: string): Request {
  return {
    protocol,
    headers: forwardedProto ? { "x-forwarded-proto": forwardedProto } : {},
  } as Request;
}

describe("getSessionCookieOptions", () => {
  it("uses SameSite=None + Secure=true for https", () => {
    const options = getSessionCookieOptions(makeReq("https"));
    expect(options).toMatchObject({
      sameSite: "none",
      secure: true,
      httpOnly: true,
      path: "/",
    });
  });

  it("uses SameSite=Lax + Secure=false for local http", () => {
    const options = getSessionCookieOptions(makeReq("http"));
    expect(options).toMatchObject({
      sameSite: "lax",
      secure: false,
      httpOnly: true,
      path: "/",
    });
  });
});

