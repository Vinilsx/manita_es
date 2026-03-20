import {
  boolean,
  integer,
  pgEnum,
  pgTable,
  real,
  serial,
  text,
  timestamp,
  unique,
  varchar,
} from "drizzle-orm/pg-core";

// ---------------------------------------------------------------------------
// Enums
// ---------------------------------------------------------------------------
export const userRoleEnum = pgEnum("user_role", ["user", "admin", "provider", "customer"]);
export const urgencyEnum = pgEnum("urgency", ["low", "medium", "high"]);
export const requestStatusEnum = pgEnum("request_status", ["open", "in_progress", "closed", "cancelled"]);
export const confirmationStatusEnum = pgEnum("confirmation_status", ["pending", "sent", "failed"]);
export const notificationTypeEnum = pgEnum("notification_type", ["new_lead", "token_added", "lead_unlocked", "system"]);

// ---------------------------------------------------------------------------
// Users
// ---------------------------------------------------------------------------
export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 128 }),
  role: userRoleEnum("role").default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

// ---------------------------------------------------------------------------
// Service Categories
// ---------------------------------------------------------------------------
export const categories = pgTable("categories", {
  id: serial("id").primaryKey(),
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
export const subcategories = pgTable("subcategories", {
  id: serial("id").primaryKey(),
  categoryId: integer("categoryId").notNull().references(() => categories.id, { onDelete: "cascade" }),
  name: varchar("name", { length: 120 }).notNull(),
  slug: varchar("slug", { length: 120 }).notNull().unique(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type Subcategory = typeof subcategories.$inferSelect;
export type InsertSubcategory = typeof subcategories.$inferInsert;

// ---------------------------------------------------------------------------
// Cities (Spain)
// ---------------------------------------------------------------------------
export const cities = pgTable("cities", {
  id: serial("id").primaryKey(),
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
export const providerProfiles = pgTable("providerProfiles", {
  id: serial("id").primaryKey(),
  userId: integer("userId").notNull().unique().references(() => users.id, { onDelete: "cascade" }),
  bio: text("bio"),
  phone: varchar("phone", { length: 30 }),
  avatarUrl: text("avatarUrl"),
  tokenBalance: integer("tokenBalance").default(0).notNull(),
  isVerified: boolean("isVerified").default(false).notNull(),
  avgRating: real("avgRating").default(0),
  totalReviews: integer("totalReviews").default(0).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
});

export type ProviderProfile = typeof providerProfiles.$inferSelect;
export type InsertProviderProfile = typeof providerProfiles.$inferInsert;

// ---------------------------------------------------------------------------
// Provider <-> Subcategory (many-to-many)
// ---------------------------------------------------------------------------
export const providerCategories = pgTable(
  "providerCategories",
  {
    id: serial("id").primaryKey(),
    providerId: integer("providerId").notNull().references(() => providerProfiles.id, { onDelete: "cascade" }),
    subcategoryId: integer("subcategoryId").notNull().references(() => subcategories.id, { onDelete: "cascade" }),
  },
  (t) => [unique("uq_provider_subcat").on(t.providerId, t.subcategoryId)]
);

export type ProviderCategory = typeof providerCategories.$inferSelect;

// ---------------------------------------------------------------------------
// Provider <-> City (many-to-many)
// ---------------------------------------------------------------------------
export const providerCities = pgTable(
  "providerCities",
  {
    id: serial("id").primaryKey(),
    providerId: integer("providerId").notNull().references(() => providerProfiles.id, { onDelete: "cascade" }),
    cityId: integer("cityId").notNull().references(() => cities.id, { onDelete: "cascade" }),
  },
  (t) => [unique("uq_provider_city").on(t.providerId, t.cityId)]
);

export type ProviderCity = typeof providerCities.$inferSelect;

// ---------------------------------------------------------------------------
// Service Requests
// ---------------------------------------------------------------------------
export const serviceRequests = pgTable("serviceRequests", {
  id: serial("id").primaryKey(),
  customerId: integer("customerId").references(() => users.id, { onDelete: "set null" }),
  categoryId: integer("categoryId").notNull().references(() => categories.id),
  subcategoryId: integer("subcategoryId").notNull().references(() => subcategories.id),
  cityId: integer("cityId").notNull().references(() => cities.id),
  fromCity: varchar("fromCity", { length: 120 }),
  fromPostalCode: varchar("fromPostalCode", { length: 10 }),
  toCity: varchar("toCity", { length: 120 }),
  toPostalCode: varchar("toPostalCode", { length: 10 }),
  title: varchar("title", { length: 200 }).notNull(),
  description: text("description").notNull(),
  preferredDate: timestamp("preferredDate"),
  urgency: urgencyEnum("urgency").default("medium"),
  status: requestStatusEnum("status").default("open").notNull(),
  // Contact info (stored separately for privacy — only revealed after unlock)
  contactName: varchar("contactName", { length: 120 }).notNull(),
  contactEmail: varchar("contactEmail", { length: 320 }).notNull(),
  contactPhone: varchar("contactPhone", { length: 30 }).notNull(),
  contactPhoneAlt: varchar("contactPhoneAlt", { length: 30 }),
  requestConfirmationStatus: confirmationStatusEnum("requestConfirmationStatus").default("pending").notNull(),
  requestConfirmationSentAt: timestamp("requestConfirmationSentAt"),
  // Anti-spam honeypot (should always be empty)
  honeypot: varchar("honeypot", { length: 100 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
});

export type ServiceRequest = typeof serviceRequests.$inferSelect;
export type InsertServiceRequest = typeof serviceRequests.$inferInsert;

// ---------------------------------------------------------------------------
// Lead Unlocks
// ---------------------------------------------------------------------------
export const leadUnlocks = pgTable(
  "leadUnlocks",
  {
    id: serial("id").primaryKey(),
    providerId: integer("providerId").notNull().references(() => providerProfiles.id, { onDelete: "cascade" }),
    requestId: integer("requestId").notNull().references(() => serviceRequests.id, { onDelete: "cascade" }),
    tokensSpent: integer("tokensSpent").notNull(),
    unlockedAt: timestamp("unlockedAt").defaultNow().notNull(),
  },
  (t) => [unique("uq_lead_unlock").on(t.providerId, t.requestId)]
);

export type LeadUnlock = typeof leadUnlocks.$inferSelect;

// ---------------------------------------------------------------------------
// Token Transactions
// ---------------------------------------------------------------------------
export const tokenTransactions = pgTable("tokenTransactions", {
  id: serial("id").primaryKey(),
  providerId: integer("providerId").notNull().references(() => providerProfiles.id, { onDelete: "cascade" }),
  delta: integer("delta").notNull(), // positive = credit, negative = debit
  reason: varchar("reason", { length: 200 }).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type TokenTransaction = typeof tokenTransactions.$inferSelect;

// ---------------------------------------------------------------------------
// Reviews
// ---------------------------------------------------------------------------
export const reviews = pgTable("reviews", {
  id: serial("id").primaryKey(),
  providerId: integer("providerId").notNull().references(() => providerProfiles.id, { onDelete: "cascade" }),
  customerId: integer("customerId").references(() => users.id, { onDelete: "set null" }),
  requestId: integer("requestId").references(() => serviceRequests.id, { onDelete: "set null" }),
  rating: integer("rating").notNull(), // 1-5
  comment: text("comment"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type Review = typeof reviews.$inferSelect;

// ---------------------------------------------------------------------------
// Notifications
// ---------------------------------------------------------------------------
export const notifications = pgTable("notifications", {
  id: serial("id").primaryKey(),
  userId: integer("userId").notNull().references(() => users.id, { onDelete: "cascade" }),
  title: varchar("title", { length: 200 }).notNull(),
  body: text("body"),
  type: notificationTypeEnum("type").default("system").notNull(),
  isRead: boolean("isRead").default(false).notNull(),
  relatedId: integer("relatedId"), // requestId or other entity
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type Notification = typeof notifications.$inferSelect;

// ---------------------------------------------------------------------------
// Service Request Images
// ---------------------------------------------------------------------------
export const serviceRequestImages = pgTable("serviceRequestImages", {
  id: serial("id").primaryKey(),
  requestId: integer("requestId").references(() => serviceRequests.id, { onDelete: "cascade" }),
  uploadToken: varchar("uploadToken", { length: 64 }).notNull().unique(),
  storageKey: varchar("storageKey", { length: 255 }).notNull(),
  url: varchar("url", { length: 500 }).notNull(),
  mimeType: varchar("mimeType", { length: 50 }).notNull(),
  sizeBytes: integer("sizeBytes").notNull(),
  originalName: varchar("originalName", { length: 255 }),
  sortOrder: integer("sortOrder").default(0).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type ServiceRequestImage = typeof serviceRequestImages.$inferSelect;
