import { Router } from "express";
import { createLocalUser, createJWT, verifyJWT, getUserById } from "./local-auth";
import { COOKIE_NAME } from "../shared/const";
import { getSessionCookieOptions } from "./_core/cookies";

const router = Router();

/**
 * Local authentication routes for Docker development
 * POST /api/local/register - Create account
 * POST /api/local/login - Login with email
 * POST /api/local/logout - Logout
 */

router.post("/api/local/register", async (req, res) => {
  try {
    const { email, name } = req.body;

    if (!email || !name) {
      return res.status(400).json({ error: "Email and name required" });
    }

    const user = await createLocalUser(email, name);
    const token = await createJWT(user.id, user.email!);

    const cookieOptions = getSessionCookieOptions(req);
    res.cookie(COOKIE_NAME, token, cookieOptions);

    return res.json({
      success: true,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
      },
    });
  } catch (error) {
    console.error("[Local Auth] Register error:", error);
    return res.status(500).json({ error: "Registration failed" });
  }
});

router.post("/api/local/login", async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ error: "Email required" });
    }

    const user = await createLocalUser(email, email.split("@")[0]);
    const token = await createJWT(user.id, user.email!);

    const cookieOptions = getSessionCookieOptions(req);
    res.cookie(COOKIE_NAME, token, cookieOptions);

    return res.json({
      success: true,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
      },
    });
  } catch (error) {
    console.error("[Local Auth] Login error:", error);
    return res.status(500).json({ error: "Login failed" });
  }
});

router.post("/api/local/logout", (req, res) => {
  const cookieOptions = getSessionCookieOptions(req);
  res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
  return res.json({ success: true });
});

export default router;
