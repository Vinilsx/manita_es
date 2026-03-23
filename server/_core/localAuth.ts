import { COOKIE_NAME, ONE_YEAR_MS } from "@shared/const";
import type { Express, Request, Response } from "express";
import { SignJWT } from "jose";
import { nanoid } from "nanoid";
import * as db from "../db";
import { ENV } from "./env";
import { getSessionCookieOptions } from "./cookies";
import { logger, serializeError } from "./logger";

/**
 * Simple local auth: email + password (no Manus OAuth).
 * Passwords are stored as plain SHA-256 hashes for simplicity.
 * In production, use bcrypt or argon2.
 */

async function hashPassword(password: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(password + (ENV.cookieSecret || "salt"));
  const hashBuffer = await crypto.subtle.digest("SHA-256", data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, "0")).join("");
}

async function createSessionToken(openId: string, name: string): Promise<string> {
  const secret = new TextEncoder().encode(ENV.cookieSecret);
  const expiresInMs = ONE_YEAR_MS;
  const expirationSeconds = Math.floor((Date.now() + expiresInMs) / 1000);

  return new SignJWT({ openId, appId: ENV.appId || "manita-local", name })
    .setProtectedHeader({ alg: "HS256", typ: "JWT" })
    .setExpirationTime(expirationSeconds)
    .sign(secret);
}

export function registerLocalAuthRoutes(app: Express) {
  // Register
  app.post("/api/auth/register", async (req: Request, res: Response) => {
    try {
      const { email, password, name } = req.body;
      if (!email || !password) {
        res.status(400).json({ error: "Email y contraseña son obligatorios." });
        return;
      }

      // Check if user already exists
      const existing = await db.getUserByEmail(email);
      if (existing) {
        res.status(409).json({ error: "Ya existe una cuenta con este email." });
        return;
      }

      const hashedPassword = await hashPassword(password);
      const openId = `local_${nanoid(16)}`;

      await db.upsertUser({
        openId,
        name: name || email.split("@")[0],
        email,
        loginMethod: `local:${hashedPassword}`,
        role: "provider",
        lastSignedIn: new Date(),
      });

      const user = await db.getUserByOpenId(openId);
      if (!user) {
        res.status(500).json({ error: "Error al crear usuario." });
        return;
      }

      const existingProfile = await db.getProviderProfileByUserId(user.id);
      if (!existingProfile) {
        await db.createProviderProfile({ userId: user.id });
      }

      const token = await createSessionToken(openId, user.name || "");
      const cookieOptions = getSessionCookieOptions(req);
      res.cookie(COOKIE_NAME, token, { ...cookieOptions, maxAge: ONE_YEAR_MS });

      res.json({ success: true, user: { id: user.id, name: user.name, email: user.email, role: user.role } });
    } catch (error) {
      logger.error("auth_register_failed", "Provider registration failed", {
        error: serializeError(error),
      });
      res.status(500).json({ error: "Error interno del servidor." });
    }
  });

  // Login
  app.post("/api/auth/login", async (req: Request, res: Response) => {
    try {
      const { email, password } = req.body;
      if (!email || !password) {
        res.status(400).json({ error: "Email y contraseña son obligatorios." });
        return;
      }

      const user = await db.getUserByEmail(email);
      if (!user) {
        res.status(401).json({ error: "Credenciales incorrectas." });
        return;
      }

      if (user.role !== "provider" && user.role !== "admin") {
        res.status(403).json({ error: "Solo profesionales pueden iniciar sesión." });
        return;
      }

      // Verify password
      const hashedPassword = await hashPassword(password);
      const storedHash = user.loginMethod?.replace("local:", "") || "";
      if (hashedPassword !== storedHash) {
        res.status(401).json({ error: "Credenciales incorrectas." });
        return;
      }

      // Update last signed in
      await db.upsertUser({ openId: user.openId, lastSignedIn: new Date() });

      if (user.role === "provider") {
        const profile = await db.getProviderProfileByUserId(user.id);
        if (!profile) {
          await db.createProviderProfile({ userId: user.id });
        }
      }

      const token = await createSessionToken(user.openId, user.name || "");
      const cookieOptions = getSessionCookieOptions(req);
      res.cookie(COOKIE_NAME, token, { ...cookieOptions, maxAge: ONE_YEAR_MS });

      res.json({ success: true, user: { id: user.id, name: user.name, email: user.email, role: user.role } });
    } catch (error) {
      logger.error("auth_login_failed", "Provider login failed", {
        error: serializeError(error),
      });
      res.status(500).json({ error: "Error interno del servidor." });
    }
  });
}
