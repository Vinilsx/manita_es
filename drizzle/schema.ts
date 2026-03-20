import {
  boolean,
  int,
  mysqlEnum,
  mysqlTable,
  text,
  timestamp,
  varchar,
  float,
  unique,
} from "drizzle-orm/mysql-core";

// ---------------------------------------------------------------------------
// Users
// ---------------------------------------------------------------------------
export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 128 }),
  role: mysqlEnum("role", ["user", "admin", "provider", "customer"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

// ---------------------------------------------------------------------------
// Service Categories
// ---------------------------------------------------------------------------
export const categories = mysqlTable("categories", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 120 }).notNull(),
  slug: varchar("slug", { length: 120 }).notNull().unique(),
  icon: varchar("icon", { length: 80 }),
  description: text("description"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type Category = typeof categories.$inferSelect;
export type InsertCategory = typeof categories.$inferInsert;

// ---------------------------------------------------------------------------
// Subcategories
// ---------------------------------------------------------------------------
export const subcategories = mysqlTable("subcategories", {
  id: int("id").autoincrement().primaryKey(),
  categoryId: int("categoryId").notNull().references(() => categories.id, { onDelete: "cascade" }),
  name: varchar("name", { length: 120 }).notNull(),
  slug: varchar("slug", { length: 120 }).notNull().unique(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type Subcategory = typeof subcategories.$inferSelect;
export type InsertSubcategory = typeof subcategories.$inferInsert;

// ---------------------------------------------------------------------------
// Cities (Spain)
// ---------------------------------------------------------------------------
export const cities = mysqlTable("cities", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 120 }).notNull(),
  province: varchar("province", { length: 120 }),
  community: varchar("community", { length: 120 }),
  countryCode: varchar("countryCode", { length: 4 }).default("ES").notNull(),
});

export type City = typeof cities.$inferSelect;
export type InsertCity = typeof cities.$inferInsert;

// ---------------------------------------------------------------------------
// Provider Profiles
// ---------------------------------------------------------------------------
export const providerProfiles = mysqlTable("providerProfiles", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull().unique().references(() => users.id, { onDelete: "cascade" }),
  bio: text("bio"),
  phone: varchar("phone", { length: 30 }),
  avatarUrl: text("avatarUrl"),
  tokenBalance: int("tokenBalance").default(0).notNull(),
  isVerified: boolean("isVerified").default(false).notNull(),
  avgRating: float("avgRating").default(0),
  totalReviews: int("totalReviews").default(0).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type ProviderProfile = typeof providerProfiles.$inferSelect;
export type InsertProviderProfile = typeof providerProfiles.$inferInsert;

// ---------------------------------------------------------------------------
// Provider <-> Subcategory (many-to-many)
// ---------------------------------------------------------------------------
export const providerCategories = mysqlTable(
  "providerCategories",
  {
    id: int("id").autoincrement().primaryKey(),
    providerId: int("providerId").notNull().references(() => providerProfiles.id, { onDelete: "cascade" }),
    subcategoryId: int("subcategoryId").notNull().references(() => subcategories.id, { onDelete: "cascade" }),
  },
  (t) => [unique("uq_provider_subcat").on(t.providerId, t.subcategoryId)]
);

export type ProviderCategory = typeof providerCategories.$inferSelect;

// ---------------------------------------------------------------------------
// Provider <-> City (many-to-many)
// ---------------------------------------------------------------------------
export const providerCities = mysqlTable(
  "providerCities",
  {
    id: int("id").autoincrement().primaryKey(),
    providerId: int("providerId").notNull().references(() => providerProfiles.id, { onDelete: "cascade" }),
    cityId: int("cityId").notNull().references(() => cities.id, { onDelete: "cascade" }),
  },
  (t) => [unique("uq_provider_city").on(t.providerId, t.cityId)]
);

export type ProviderCity = typeof providerCities.$inferSelect;

// ---------------------------------------------------------------------------
// Service Requests
// ---------------------------------------------------------------------------
export const serviceRequests = mysqlTable("serviceRequests", {
  id: int("id").autoincrement().primaryKey(),
  customerId: int("customerId").references(() => users.id, { onDelete: "set null" }),
  categoryId: int("categoryId").notNull().references(() => categories.id),
  subcategoryId: int("subcategoryId").notNull().references(() => subcategories.id),
  cityId: int("cityId").notNull().references(() => cities.id),
  fromCity: varchar("fromCity", { length: 120 }),
  fromPostalCode: varchar("fromPostalCode", { length: 10 }),
  toCity: varchar("toCity", { length: 120 }),
  toPostalCode: varchar("toPostalCode", { length: 10 }),
  title: varchar("title", { length: 200 }).notNull(),
  description: text("description").notNull(),
  preferredDate: timestamp("preferredDate"),
  urgency: mysqlEnum("urgency", ["low", "medium", "high"]).default("medium"),
  status: mysqlEnum("status", ["open", "in_progress", "closed", "cancelled"]).default("open").notNull(),
  // Contact info (stored separately for privacy — only revealed after unlock)
  contactName: varchar("contactName", { length: 120 }).notNull(),
  contactEmail: varchar("contactEmail", { length: 320 }).notNull(),
  contactPhone: varchar("contactPhone", { length: 30 }).notNull(),
  contactPhoneAlt: varchar("contactPhoneAlt", { length: 30 }),
  requestConfirmationStatus: mysqlEnum("requestConfirmationStatus", ["pending", "sent", "failed"]).default("pending").notNull(),
  requestConfirmationSentAt: timestamp("requestConfirmationSentAt"),
  // Anti-spam honeypot (should always be empty)
  honeypot: varchar("honeypot", { length: 100 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type ServiceRequest = typeof serviceRequests.$inferSelect;
export type InsertServiceRequest = typeof serviceRequests.$inferInsert;

// ---------------------------------------------------------------------------
// Lead Unlocks
// ---------------------------------------------------------------------------
export const leadUnlocks = mysqlTable(
  "leadUnlocks",
  {
    id: int("id").autoincrement().primaryKey(),
    providerId: int("providerId").notNull().references(() => providerProfiles.id, { onDelete: "cascade" }),
    requestId: int("requestId").notNull().references(() => serviceRequests.id, { onDelete: "cascade" }),
    tokensSpent: int("tokensSpent").notNull(),
    unlockedAt: timestamp("unlockedAt").defaultNow().notNull(),
  },
  (t) => [unique("uq_lead_unlock").on(t.providerId, t.requestId)]
);

export type LeadUnlock = typeof leadUnlocks.$inferSelect;

// ---------------------------------------------------------------------------
// Token Transactions
// ---------------------------------------------------------------------------
export const tokenTransactions = mysqlTable("tokenTransactions", {
  id: int("id").autoincrement().primaryKey(),
  providerId: int("providerId").notNull().references(() => providerProfiles.id, { onDelete: "cascade" }),
  delta: int("delta").notNull(), // positive = credit, negative = debit
  reason: varchar("reason", { length: 200 }).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type TokenTransaction = typeof tokenTransactions.$inferSelect;

// ---------------------------------------------------------------------------
// Reviews
// ---------------------------------------------------------------------------
export const reviews = mysqlTable("reviews", {
  id: int("id").autoincrement().primaryKey(),
  providerId: int("providerId").notNull().references(() => providerProfiles.id, { onDelete: "cascade" }),
  customerId: int("customerId").references(() => users.id, { onDelete: "set null" }),
  requestId: int("requestId").references(() => serviceRequests.id, { onDelete: "set null" }),
  rating: int("rating").notNull(), // 1-5
  comment: text("comment"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type Review = typeof reviews.$inferSelect;

// ---------------------------------------------------------------------------
// Notifications
// ---------------------------------------------------------------------------
export const notifications = mysqlTable("notifications", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull().references(() => users.id, { onDelete: "cascade" }),
  title: varchar("title", { length: 200 }).notNull(),
  body: text("body"),
  type: mysqlEnum("type", ["new_lead", "token_added", "lead_unlocked", "system"]).default("system").notNull(),
  isRead: boolean("isRead").default(false).notNull(),
  relatedId: int("relatedId"), // requestId or other entity
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type Notification = typeof notifications.$inferSelect;

// ---------------------------------------------------------------------------
// Service Request Images
// ---------------------------------------------------------------------------
export const serviceRequestImages = mysqlTable("serviceRequestImages", {
  id: int("id").autoincrement().primaryKey(),
  requestId: int("requestId").references(() => serviceRequests.id, { onDelete: "cascade" }),
  uploadToken: varchar("uploadToken", { length: 64 }).notNull().unique(),
  storageKey: varchar("storageKey", { length: 255 }).notNull(),
  url: varchar("url", { length: 500 }).notNull(),
  mimeType: varchar("mimeType", { length: 50 }).notNull(),
  sizeBytes: int("sizeBytes").notNull(),
  originalName: varchar("originalName", { length: 255 }),
  sortOrder: int("sortOrder").default(0).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type ServiceRequestImage = typeof serviceRequestImages.$inferSelect;
