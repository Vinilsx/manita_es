import { beforeEach, describe, expect, it, vi } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";
import * as db from "./db";
import { resetRequestRateLimiters } from "./request-rate-limit";

function makePublicCtx(): TrpcContext {
  return {
    user: null,
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: {
      clearCookie: () => {},
    } as TrpcContext["res"],
  };
}

describe("requests phone validation", () => {
  beforeEach(() => {
    resetRequestRateLimiters();
  });

  it("rejects phone numbers outside Spain", async () => {
    const caller = appRouter.createCaller(makePublicCtx());

    await expect(
      caller.requests.create({
        title: "Necesito fontanero urgente",
        description: "Tengo una fuga de agua en la cocina.",
        categoryId: 1,
        subcategoryId: 1,
        cityId: 1,
        deadlineStartDate: "2026-04-01",
        deadlineEndDate: "2026-04-03",
        contactName: "Juan",
        contactEmail: "juan@example.com",
        contactPhone: "+351912345678",
      })
    ).rejects.toMatchObject({
      code: "BAD_REQUEST",
    });
  });

  it("requires origin and destination data for moving requests", async () => {
    const categorySpy = vi.spyOn(db, "getCategoryById").mockResolvedValue({
      id: 5,
      slug: "mudanzas",
      name: "Mudanzas",
      icon: null,
      description: null,
      createdAt: new Date(),
    } as Awaited<ReturnType<typeof db.getCategoryById>>);
    const citySpy = vi.spyOn(db, "getCityById").mockResolvedValue({
      id: 1,
      name: "Madrid",
      province: "Madrid",
      community: "Comunidad de Madrid",
      countryCode: "ES",
    } as Awaited<ReturnType<typeof db.getCityById>>);

    const caller = appRouter.createCaller(makePublicCtx());

    await expect(
      caller.requests.create({
        title: "Necesito una mudanza",
        description: "Necesito trasladar muebles y cajas entre ciudades.",
        categoryId: 5,
        subcategoryId: 1,
        cityId: 1,
        deadlineStartDate: "2026-04-01",
        deadlineEndDate: "2026-04-03",
        contactName: "Juan",
        contactEmail: "juan@example.com",
        contactPhone: "+34600111222",
      })
    ).rejects.toMatchObject({
      code: "BAD_REQUEST",
    });

    categorySpy.mockRestore();
    citySpy.mockRestore();
  });
});
