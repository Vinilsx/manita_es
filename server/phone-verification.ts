import { and, desc, eq, gt, isNull } from "drizzle-orm";
import { nanoid } from "nanoid";
import { phoneVerifications } from "../drizzle/schema";
import { getDb } from "./db";

export type PhoneVerificationPurpose = "request_contact" | "provider_signup";

const PHONE_VERIFICATION_EXPIRATION_MINUTES = 10;

function buildVerificationCode() {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

function getExpirationDate() {
  return new Date(Date.now() + PHONE_VERIFICATION_EXPIRATION_MINUTES * 60 * 1000);
}

export async function createPhoneVerification(input: {
  phone: string;
  purpose: PhoneVerificationPurpose;
}) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");

  const verificationCode = buildVerificationCode();
  const verificationToken = nanoid(32);
  const expiresAt = getExpirationDate();

  const [created] = await db
    .insert(phoneVerifications)
    .values({
      phone: input.phone,
      purpose: input.purpose,
      verificationCode,
      verificationToken,
      expiresAt,
    })
    .returning();

  return created;
}

export async function getPhoneVerificationByToken(verificationToken: string) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db
    .select()
    .from(phoneVerifications)
    .where(eq(phoneVerifications.verificationToken, verificationToken))
    .limit(1);

  return result[0];
}

export async function verifyPhoneVerificationCode(input: {
  verificationToken: string;
  code: string;
}) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");

  const verification = await getPhoneVerificationByToken(input.verificationToken);
  if (!verification) return undefined;

  if (verification.verifiedAt || verification.consumedAt) return undefined;
  if (verification.expiresAt.getTime() < Date.now()) return undefined;
  if (verification.verificationCode !== input.code) return undefined;

  const [updated] = await db
    .update(phoneVerifications)
    .set({ verifiedAt: new Date() })
    .where(eq(phoneVerifications.id, verification.id))
    .returning();

  return updated;
}

export async function consumeVerifiedPhoneVerification(input: {
  verificationToken: string;
  phone: string;
  purpose: PhoneVerificationPurpose;
}) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");

  const result = await db
    .select()
    .from(phoneVerifications)
    .where(
      and(
        eq(phoneVerifications.verificationToken, input.verificationToken),
        eq(phoneVerifications.phone, input.phone),
        eq(phoneVerifications.purpose, input.purpose),
        isNull(phoneVerifications.consumedAt),
        gt(phoneVerifications.expiresAt, new Date())
      )
    )
    .orderBy(desc(phoneVerifications.createdAt))
    .limit(1);

  const verification = result[0];
  if (!verification?.verifiedAt) return undefined;

  const [updated] = await db
    .update(phoneVerifications)
    .set({ consumedAt: new Date() })
    .where(eq(phoneVerifications.id, verification.id))
    .returning();

  return updated;
}
