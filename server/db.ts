import { and, desc, eq, inArray, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import {
  InsertUser,
  categories,
  cities,
  leadUnlocks,
  notifications,
  providerCategories,
  providerCities,
  providerProfiles,
  reviews,
  serviceRequestImages,
  serviceRequests,
  subcategories,
  tokenTransactions,
  users,
} from "../drizzle/schema";
import { ENV } from "./_core/env";
import { logger, serializeError } from "./_core/logger";

let _db: ReturnType<typeof drizzle> | null = null;
let _pool: Pool | null = null;
const SEARCH_FROM = "ÁÀÂÄÃáàâäãÉÈÊËéèêëÍÌÎÏíìîïÓÒÔÖÕóòôöõÚÙÛÜúùûüÑñÇç";
const SEARCH_TO = "AAAAAaaaaaEEEEeeeeIIIIiiiiOOOOOoooooUUUUuuuuNnCc";

function normalizeSearchTerm(value: string) {
  return value
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

function normalizedSqlText(column: typeof cities.name | typeof cities.province | typeof cities.community) {
  return sql`translate(lower(coalesce(${column}, '')), ${SEARCH_FROM}, ${SEARCH_TO})`;
}

// Lazily create the drizzle instance so local tooling can run without a DB.
export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _pool = new Pool({ connectionString: process.env.DATABASE_URL });
      _db = drizzle(_pool);
      logger.debug("database_connected", "Database connection pool initialized");
    } catch (error) {
      logger.warn("database_connect_failed", "Failed to initialize database connection", {
        error: serializeError(error),
      });
      _db = null;
      _pool = null;
    }
  }
  return _db;
}

// ---------------------------------------------------------------------------
// User helpers
// ---------------------------------------------------------------------------
export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) throw new Error("User openId is required for upsert");
  const db = await getDb();
  if (!db) {
    logger.warn("database_unavailable", "Cannot upsert user because the database is unavailable");
    return;
  }

  try {
    const values: InsertUser = { openId: user.openId };
    const updateSet: Record<string, unknown> = {};
    const textFields = ["name", "email", "loginMethod"] as const;

    for (const field of textFields) {
      const value = user[field];
      if (value === undefined) continue;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    }

    if (user.lastSignedIn !== undefined) { values.lastSignedIn = user.lastSignedIn; updateSet.lastSignedIn = user.lastSignedIn; }
    if (user.role !== undefined) { values.role = user.role; updateSet.role = user.role; }
    else if (user.openId === ENV.ownerOpenId) { values.role = "admin"; updateSet.role = "admin"; }
    if (!values.lastSignedIn) values.lastSignedIn = new Date();
    if (Object.keys(updateSet).length === 0) updateSet.lastSignedIn = new Date();

    await db.insert(users).values(values).onConflictDoUpdate({ target: users.openId, set: updateSet });
  } catch (error) {
    logger.error("user_upsert_failed", "Failed to upsert user", {
      openId: user.openId,
      error: serializeError(error),
    });
    throw error;
  }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);
  return result[0];
}

export async function getUserById(id: number) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(users).where(eq(users.id, id)).limit(1);
  return result[0];
}

export async function getUserByEmail(email: string) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(users).where(eq(users.email, email)).limit(1);
  return result[0];
}

export async function updateUserRole(userId: number, role: "user" | "admin" | "provider" | "customer") {
  const db = await getDb();
  if (!db) return;
  await db.update(users).set({ role }).where(eq(users.id, userId));
}

// ---------------------------------------------------------------------------
// Category helpers
// ---------------------------------------------------------------------------
export async function getAllCategories() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(categories).orderBy(categories.name);
}

export async function getCategoryBySlug(slug: string) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(categories).where(eq(categories.slug, slug)).limit(1);
  return result[0];
}

export async function getCategoryById(id: number) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(categories).where(eq(categories.id, id)).limit(1);
  return result[0];
}

export async function getSubcategoriesByCategoryId(categoryId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(subcategories).where(eq(subcategories.categoryId, categoryId)).orderBy(subcategories.name);
}

export async function getAllSubcategories() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(subcategories).orderBy(subcategories.name);
}

export async function createCategory(data: { name: string; slug: string; icon?: string; description?: string }) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  await db.insert(categories).values(data);
}

export async function updateCategory(id: number, data: { name?: string; icon?: string; description?: string }) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  await db.update(categories).set(data).where(eq(categories.id, id));
}

export async function deleteCategory(id: number) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  await db.delete(categories).where(eq(categories.id, id));
}

export async function createSubcategory(data: { categoryId: number; name: string; slug: string }) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  await db.insert(subcategories).values(data);
}

export async function deleteSubcategory(id: number) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  await db.delete(subcategories).where(eq(subcategories.id, id));
}

// ---------------------------------------------------------------------------
// City helpers
// ---------------------------------------------------------------------------
export async function searchCities(query: string, limit = 20) {
  const db = await getDb();
  if (!db) return [];
  const normalizedQuery = normalizeSearchTerm(query);
  if (normalizedQuery.length === 0) return [];

  const containsPattern = `%${normalizedQuery}%`;
  const startsPattern = `${normalizedQuery}%`;
  const normalizedName = normalizedSqlText(cities.name);
  const normalizedProvince = normalizedSqlText(cities.province);
  const normalizedCommunity = normalizedSqlText(cities.community);

  return db
    .select()
    .from(cities)
    .where(sql`
      ${normalizedName} LIKE ${containsPattern}
      OR ${normalizedProvince} LIKE ${containsPattern}
      OR ${normalizedCommunity} LIKE ${containsPattern}
    `)
    .orderBy(
      sql`CASE WHEN ${normalizedName} LIKE ${startsPattern} THEN 0 ELSE 1 END`,
      cities.name
    )
    .limit(limit);
}

export async function getAllCities() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(cities).orderBy(cities.community, cities.name);
}

export async function getCityById(id: number) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(cities).where(eq(cities.id, id)).limit(1);
  return result[0];
}

// ---------------------------------------------------------------------------
// Provider Profile helpers
// ---------------------------------------------------------------------------
export async function getProviderProfileByUserId(userId: number) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(providerProfiles).where(eq(providerProfiles.userId, userId)).limit(1);
  return result[0];
}

export async function getProviderProfileById(id: number) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(providerProfiles).where(eq(providerProfiles.id, id)).limit(1);
  return result[0];
}

export async function createProviderProfile(data: { userId: number; bio?: string; phone?: string }) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  await db.insert(providerProfiles).values(data);
  return getProviderProfileByUserId(data.userId);
}

export async function updateProviderProfile(id: number, data: { bio?: string; phone?: string; avatarUrl?: string }) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  await db.update(providerProfiles).set(data).where(eq(providerProfiles.id, id));
}

export async function getProviderSubcategories(providerId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select({ subcategoryId: providerCategories.subcategoryId })
    .from(providerCategories)
    .where(eq(providerCategories.providerId, providerId));
}

export async function setProviderSubcategories(providerId: number, subcategoryIds: number[]) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  await db.delete(providerCategories).where(eq(providerCategories.providerId, providerId));
  if (subcategoryIds.length > 0) {
    await db.insert(providerCategories).values(subcategoryIds.map(id => ({ providerId, subcategoryId: id })));
  }
}

export async function getProviderCities(providerId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select({ cityId: providerCities.cityId })
    .from(providerCities)
    .where(eq(providerCities.providerId, providerId));
}

export async function setProviderCities(providerId: number, cityIds: number[]) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  await db.delete(providerCities).where(eq(providerCities.providerId, providerId));
  if (cityIds.length > 0) {
    await db.insert(providerCities).values(cityIds.map(id => ({ providerId, cityId: id })));
  }
}

export async function getProviderReviews(providerId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(reviews).where(eq(reviews.providerId, providerId)).orderBy(desc(reviews.createdAt)).limit(20);
}

// ---------------------------------------------------------------------------
// Service Request helpers
// ---------------------------------------------------------------------------
export async function createServiceRequest(data: {
  customerId?: number;
  categoryId: number;
  subcategoryId: number;
  cityId: number;
  fromCity?: string;
  fromPostalCode?: string;
  toCity?: string;
  toPostalCode?: string;
  title: string;
  description: string;
  deadlineStartDate?: Date;
  deadlineEndDate?: Date;
  urgency?: "low" | "medium" | "high";
  contactName: string;
  contactEmail: string;
  contactPreference: "email" | "phone" | "whatsapp";
  contactPhone: string;
  contactPhoneAlt?: string;
  contactPhoneVerifiedAt?: Date;
}) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  const [inserted] = await db.insert(serviceRequests).values(data).returning({ id: serviceRequests.id });
  return inserted ? getServiceRequestById(inserted.id) : undefined;
}

export async function getServiceRequestById(id: number) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(serviceRequests).where(eq(serviceRequests.id, id)).limit(1);
  return result[0];
}

export async function createPendingRequestImage(data: {
  uploadToken: string;
  storageKey: string;
  url: string;
  mimeType: string;
  sizeBytes: number;
  originalName?: string;
}) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  await db.insert(serviceRequestImages).values(data);
}

export async function getPendingRequestImages(uploadTokens: string[]) {
  if (uploadTokens.length === 0) return [];
  const db = await getDb();
  if (!db) return [];
  return db
    .select()
    .from(serviceRequestImages)
    .where(
      and(
        inArray(serviceRequestImages.uploadToken, uploadTokens),
        sql`${serviceRequestImages.requestId} IS NULL`
      )
    );
}

export async function attachRequestImages(
  requestId: number,
  images: Array<{
    id: number;
    storageKey: string;
    url: string;
    sortOrder: number;
  }>
) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");

  for (const image of images) {
    await db
      .update(serviceRequestImages)
      .set({
        requestId,
        storageKey: image.storageKey,
        url: image.url,
        sortOrder: image.sortOrder,
      })
      .where(eq(serviceRequestImages.id, image.id));
  }
}

export async function getRequestImages(requestId: number) {
  const db = await getDb();
  if (!db) return [];
  return db
    .select()
    .from(serviceRequestImages)
    .where(eq(serviceRequestImages.requestId, requestId))
    .orderBy(serviceRequestImages.sortOrder, serviceRequestImages.id);
}

export async function updateRequestConfirmationStatus(
  requestId: number,
  status: "pending" | "sent" | "failed"
) {
  const db = await getDb();
  if (!db) return;

  await db
    .update(serviceRequests)
    .set({
      requestConfirmationStatus: status,
      requestConfirmationSentAt: status === "sent" ? new Date() : null,
    })
    .where(eq(serviceRequests.id, requestId));
}

export async function getServiceRequestsByCustomer(customerId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(serviceRequests)
    .where(eq(serviceRequests.customerId, customerId))
    .orderBy(desc(serviceRequests.createdAt));
}

export async function getRecentRequests(limit = 20) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(serviceRequests).orderBy(desc(serviceRequests.createdAt)).limit(limit);
}

// ---------------------------------------------------------------------------
// Lead helpers
// ---------------------------------------------------------------------------
export async function getMatchingLeads(providerId: number, page = 0, pageSize = 10) {
  const db = await getDb();
  if (!db) return [];

  // Get provider's subcategories and cities
  const provSubcats = await db.select({ subcategoryId: providerCategories.subcategoryId })
    .from(providerCategories).where(eq(providerCategories.providerId, providerId));
  const provCityList = await db.select({ cityId: providerCities.cityId })
    .from(providerCities).where(eq(providerCities.providerId, providerId));

  if (provSubcats.length === 0 || provCityList.length === 0) return [];

  const subcatIds = provSubcats.map(r => r.subcategoryId);
  const cityIds = provCityList.map(r => r.cityId);

  return db.select({
    id: serviceRequests.id,
    categoryId: serviceRequests.categoryId,
    subcategoryId: serviceRequests.subcategoryId,
    cityId: serviceRequests.cityId,
    cityName: cities.name,
    cityProvince: cities.province,
    cityCommunity: cities.community,
    fromCity: serviceRequests.fromCity,
    fromPostalCode: serviceRequests.fromPostalCode,
    toCity: serviceRequests.toCity,
    toPostalCode: serviceRequests.toPostalCode,
    deadlineStartDate: serviceRequests.deadlineStartDate,
    deadlineEndDate: serviceRequests.deadlineEndDate,
    title: serviceRequests.title,
    description: serviceRequests.description,
    urgency: serviceRequests.urgency,
    status: serviceRequests.status,
    contactPreference: serviceRequests.contactPreference,
    createdAt: serviceRequests.createdAt,
  })
    .from(serviceRequests)
    .innerJoin(cities, eq(serviceRequests.cityId, cities.id))
    .where(
      and(
        inArray(serviceRequests.subcategoryId, subcatIds),
        inArray(serviceRequests.cityId, cityIds),
        eq(serviceRequests.status, "open")
      )
    )
    .orderBy(desc(serviceRequests.createdAt))
    .limit(pageSize)
    .offset(page * pageSize);
}

export async function isLeadUnlocked(providerId: number, requestId: number) {
  const db = await getDb();
  if (!db) return false;
  const result = await db.select().from(leadUnlocks)
    .where(and(eq(leadUnlocks.providerId, providerId), eq(leadUnlocks.requestId, requestId)))
    .limit(1);
  return result.length > 0;
}

export async function unlockLead(providerId: number, requestId: number, tokensSpent: number) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");

  // Deduct tokens
  await db.update(providerProfiles)
    .set({ tokenBalance: sql`${providerProfiles.tokenBalance} - ${tokensSpent}` })
    .where(eq(providerProfiles.id, providerId));

  // Record transaction
  await db.insert(tokenTransactions).values({
    providerId,
    delta: -tokensSpent,
    reason: `Lead desbloqueado #${requestId}`,
  });

  // Record unlock
  await db.insert(leadUnlocks).values({ providerId, requestId, tokensSpent });
}

export async function getUnlockedLeads(providerId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select({ requestId: leadUnlocks.requestId, unlockedAt: leadUnlocks.unlockedAt })
    .from(leadUnlocks)
    .where(eq(leadUnlocks.providerId, providerId))
    .orderBy(desc(leadUnlocks.unlockedAt));
}

// ---------------------------------------------------------------------------
// Token helpers
// ---------------------------------------------------------------------------
export async function getTokenBalance(providerId: number) {
  const db = await getDb();
  if (!db) return 0;
  const result = await db.select({ tokenBalance: providerProfiles.tokenBalance })
    .from(providerProfiles).where(eq(providerProfiles.id, providerId)).limit(1);
  return result[0]?.tokenBalance ?? 0;
}

export async function getTokenTransactions(providerId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(tokenTransactions)
    .where(eq(tokenTransactions.providerId, providerId))
    .orderBy(desc(tokenTransactions.createdAt))
    .limit(50);
}

export async function adminAddTokens(providerId: number, amount: number, reason: string) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  await db.update(providerProfiles)
    .set({ tokenBalance: sql`${providerProfiles.tokenBalance} + ${amount}` })
    .where(eq(providerProfiles.id, providerId));
  await db.insert(tokenTransactions).values({ providerId, delta: amount, reason });
}

export async function getProviderByEmail(email: string) {
  const db = await getDb();
  if (!db) return undefined;
  const userResult = await db.select().from(users).where(eq(users.email, email)).limit(1);
  if (!userResult[0]) return undefined;
  const profile = await getProviderProfileByUserId(userResult[0].id);
  return profile ? { user: userResult[0], profile } : undefined;
}

// ---------------------------------------------------------------------------
// Notification helpers
// ---------------------------------------------------------------------------
export async function createNotification(data: {
  userId: number;
  title: string;
  body?: string;
  type: "new_lead" | "token_added" | "lead_unlocked" | "system";
  relatedId?: number;
}) {
  const db = await getDb();
  if (!db) return;
  await db.insert(notifications).values(data);
}

export async function getUserNotifications(userId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(notifications)
    .where(eq(notifications.userId, userId))
    .orderBy(desc(notifications.createdAt))
    .limit(30);
}

export async function markNotificationRead(id: number, userId: number) {
  const db = await getDb();
  if (!db) return;
  await db.update(notifications)
    .set({ isRead: true })
    .where(and(eq(notifications.id, id), eq(notifications.userId, userId)));
}

export async function markAllNotificationsRead(userId: number) {
  const db = await getDb();
  if (!db) return;
  await db.update(notifications).set({ isRead: true }).where(eq(notifications.userId, userId));
}

// ---------------------------------------------------------------------------
// Admin helpers
// ---------------------------------------------------------------------------
export async function getAllUsers(limit = 50) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(users).orderBy(desc(users.createdAt)).limit(limit);
}

export async function getAllProviders() {
  const db = await getDb();
  if (!db) return [];
  return db.select({
    profile: providerProfiles,
    user: users,
  })
    .from(providerProfiles)
    .innerJoin(users, eq(providerProfiles.userId, users.id))
    .orderBy(desc(providerProfiles.createdAt));
}

// Notify all providers that serve a given subcategory+city about a new lead
export async function notifyMatchingProviders(requestId: number, subcategoryId: number, cityId: number) {
  const db = await getDb();
  if (!db) return;

  // Find providers matching subcategory AND city
  const matchingProviders = await db
    .selectDistinct({ userId: providerProfiles.userId, providerId: providerProfiles.id })
    .from(providerProfiles)
    .innerJoin(providerCategories, eq(providerCategories.providerId, providerProfiles.id))
    .innerJoin(providerCities, eq(providerCities.providerId, providerProfiles.id))
    .where(
      and(
        eq(providerCategories.subcategoryId, subcategoryId),
        eq(providerCities.cityId, cityId)
      )
    );

  for (const provider of matchingProviders) {
    await createNotification({
      userId: provider.userId,
      title: "Nuevo lead disponible",
      body: "Hay una nueva solicitud que coincide con tus categorías y zona.",
      type: "new_lead",
      relatedId: requestId,
    });
  }
}
