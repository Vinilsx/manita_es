import { SignJWT, jwtVerify } from "jose";
import { getDb } from "./db";
import { users } from "../drizzle/schema";
import { eq } from "drizzle-orm";

const JWT_SECRET = new TextEncoder().encode(process.env.JWT_SECRET || "dev-secret-key-12345");

/**
 * Local authentication system for Docker development
 * Creates JWT tokens without external OAuth provider
 */

export async function createLocalUser(email: string, name: string) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  // Generate a pseudo-openId based on email
  const openId = `local-${email.replace(/[^a-z0-9]/gi, "-")}`;

  // Check if user exists
  const existing = await db
    .select()
    .from(users)
    .where(eq(users.email, email))
    .limit(1);

  if (existing.length > 0) {
    return existing[0];
  }

  // Create new user
  await db.insert(users).values({
    openId,
    email,
    name,
    loginMethod: "local",
    role: "user",
  });

  const created = await db
    .select()
    .from(users)
    .where(eq(users.email, email))
    .limit(1);

  return created[0];
}

export async function createJWT(userId: number, email: string) {
  const token = await new SignJWT({
    userId,
    email,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setExpirationTime("7d")
    .sign(JWT_SECRET);

  return token;
}

export async function verifyJWT(token: string) {
  try {
    const verified = await jwtVerify(token, JWT_SECRET);
    return verified.payload as { userId: number; email: string };
  } catch {
    return null;
  }
}

export async function getUserById(userId: number) {
  const db = await getDb();
  if (!db) return null;

  const result = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  return result[0] || null;
}
