import { describe, expect, it } from "vitest";
import { appRouter } from "./routers";
import { COOKIE_NAME } from "../shared/const";
import type { TrpcContext } from "./_core/context";

// ---------------------------------------------------------------------------
// Context helpers
// ---------------------------------------------------------------------------
type AuthenticatedUser = NonNullable<TrpcContext["user"]>;

function makeCtx(overrides: Partial<AuthenticatedUser> = {}): { ctx: TrpcContext; clearedCookies: { name: string; options: Record<string, unknown> }[] } {
  const clearedCookies: { name: string; options: Record<string, unknown> }[] = [];

  const user: AuthenticatedUser = {
    id: 1,
    openId: "test-user-openid",
    email: "test@manita.es",
    name: "Test User",
    loginMethod: "manus",
    role: "user",
    createdAt: new Date(),
    updatedAt: new Date(),
    lastSignedIn: new Date(),
    ...overrides,
  };

  const ctx: TrpcContext = {
    user,
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: {
      clearCookie: (name: string, options: Record<string, unknown>) => {
        clearedCookies.push({ name, options });
      },
    } as TrpcContext["res"],
  };

  return { ctx, clearedCookies };
}

function makePublicCtx(): TrpcContext {
  return {
    user: null,
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: {
      clearCookie: () => {},
    } as TrpcContext["res"],
  };
}

// ---------------------------------------------------------------------------
// Auth
// ---------------------------------------------------------------------------
describe("auth.logout", () => {
  it("clears the session cookie and reports success", async () => {
    const { ctx, clearedCookies } = makeCtx();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.auth.logout();

    expect(result).toEqual({ success: true });
    expect(clearedCookies).toHaveLength(1);
    expect(clearedCookies[0]?.name).toBe(COOKIE_NAME);
    expect(clearedCookies[0]?.options).toMatchObject({
      maxAge: -1,
      secure: true,
      sameSite: "none",
      httpOnly: true,
      path: "/",
    });
  });

  it("returns the current user for auth.me", async () => {
    const { ctx } = makeCtx({ name: "Ana García" });
    const caller = appRouter.createCaller(ctx);

    const me = await caller.auth.me();

    expect(me).not.toBeNull();
    expect(me?.name).toBe("Ana García");
    expect(me?.role).toBe("user");
  });

  it("returns null for auth.me when unauthenticated", async () => {
    const caller = appRouter.createCaller(makePublicCtx());
    const me = await caller.auth.me();
    expect(me).toBeNull();
  });
});

// ---------------------------------------------------------------------------
// Categories (public procedures — no DB needed)
// ---------------------------------------------------------------------------
describe("categories router", () => {
  it("categories.list returns an array (may be empty without DB)", async () => {
    const caller = appRouter.createCaller(makePublicCtx());
    // Without a real DB connection the helper returns [] gracefully
    const result = await caller.categories.list();
    expect(Array.isArray(result)).toBe(true);
  });

  it("categories.allSubcategories returns an array", async () => {
    const caller = appRouter.createCaller(makePublicCtx());
    const result = await caller.categories.allSubcategories();
    expect(Array.isArray(result)).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// Role-based access control
// ---------------------------------------------------------------------------
describe("role-based access control", () => {
  it("admin procedures reject non-admin users", async () => {
    const { ctx } = makeCtx({ role: "user" });
    const caller = appRouter.createCaller(ctx);

    await expect(caller.admin.listUsers()).rejects.toMatchObject({
      code: "FORBIDDEN",
    });
  });

  it("admin procedures reject unauthenticated requests", async () => {
    const caller = appRouter.createCaller(makePublicCtx());

    await expect(caller.admin.listUsers()).rejects.toMatchObject({
      code: "UNAUTHORIZED",
    });
  });

  it("admin procedures allow admin users", async () => {
    const { ctx } = makeCtx({ role: "admin" });
    const caller = appRouter.createCaller(ctx);

    // Should not throw (may return [] without DB)
    const result = await caller.admin.listUsers();
    expect(Array.isArray(result)).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// Service requests
// ---------------------------------------------------------------------------
describe("requests router", () => {
  it("create validates public request input", async () => {
    const caller = appRouter.createCaller(makePublicCtx());

    await expect(
      caller.requests.create({
        title: "Necesito fontanero",
        description: "Tengo una fuga en el baño",
        categoryId: 1,
        subcategoryId: 1,
        cityId: 1,
        deadlineStartDate: "2026-04-01",
        deadlineEndDate: "2026-04-03",
        contactName: "Juan",
        contactEmail: "juan@example.com",
        contactPhone: "+34600111222",
      })
    ).rejects.toBeDefined();
  });

  it("myRequests rejects unauthenticated users", async () => {
    const caller = appRouter.createCaller(makePublicCtx());
    await expect(caller.requests.myRequests()).rejects.toMatchObject({ code: "UNAUTHORIZED" });
  });
});

// ---------------------------------------------------------------------------
// Tokens
// ---------------------------------------------------------------------------
describe("tokens router", () => {
  it("balance rejects unauthenticated users", async () => {
    const caller = appRouter.createCaller(makePublicCtx());
    await expect(caller.tokens.balance()).rejects.toMatchObject({ code: "UNAUTHORIZED" });
  });

  it("transactions rejects unauthenticated users", async () => {
    const caller = appRouter.createCaller(makePublicCtx());
    await expect(caller.tokens.transactions()).rejects.toMatchObject({ code: "UNAUTHORIZED" });
  });
});

// ---------------------------------------------------------------------------
// Notifications
// ---------------------------------------------------------------------------
describe("notifications router", () => {
  it("list rejects unauthenticated users", async () => {
    const caller = appRouter.createCaller(makePublicCtx());
    await expect(caller.notifications.list()).rejects.toMatchObject({ code: "UNAUTHORIZED" });
  });
});
