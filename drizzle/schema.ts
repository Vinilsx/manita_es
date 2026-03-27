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

export const userRoleEnum = pgEnum("user_role", ["user", "admin", "provider", "customer"]);
export const urgencyEnum = pgEnum("request_urgency", ["low", "medium", "high"]);
export const requestStatusEnum = pgEnum("request_status", ["open", "in_progress", "closed", "cancelled"]);
export const requestConfirmationStatusEnum = pgEnum("request_confirmation_status", ["pending", "sent", "failed"]);
export const notificationTypeEnum = pgEnum("notification_type", ["new_lead", "token_added", "lead_unlocked", "system"]);
export const contactPreferenceEnum = pgEnum("contact_preference", ["email", "phone", "whatsapp"]);
export const phoneVerificationPurposeEnum = pgEnum("phone_verification_purpose", ["request_contact", "provider_signup"]);

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 128 }),
  role: userRoleEnum().default("user").notNull(),
  createdAt: timestamp("createdAt", { mode: "date" }).defaultNow().notNull(),
  updatedAt: timestamp("updatedAt", { mode: "date" }).defaultNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn", { mode: "date" }).defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

export const categories = pgTable("categories", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 120 }).notNull(),
  slug: varchar("slug", { length: 120 }).notNull().unique(),
  icon: varchar("icon", { length: 80 }),
  description: text("description"),
  createdAt: timestamp("createdAt", { mode: "date" }).defaultNow().notNull(),
});

export type Category = typeof categories.$inferSelect;
export type InsertCategory = typeof categories.$inferInsert;

export const subcategories = pgTable("subcategories", {
  id: serial("id").primaryKey(),
  categoryId: integer("categoryId").notNull().references(() => categories.id, { onDelete: "cascade" }),
  name: varchar("name", { length: 120 }).notNull(),
  slug: varchar("slug", { length: 120 }).notNull().unique(),
  createdAt: timestamp("createdAt", { mode: "date" }).defaultNow().notNull(),
});

export type Subcategory = typeof subcategories.$inferSelect;
export type InsertSubcategory = typeof subcategories.$inferInsert;

export const cities = pgTable("cities", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 120 }).notNull(),
  province: varchar("province", { length: 120 }),
  community: varchar("community", { length: 120 }),
  countryCode: varchar("countryCode", { length: 4 }).default("ES").notNull(),
});

export type City = typeof cities.$inferSelect;
export type InsertCity = typeof cities.$inferInsert;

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
  createdAt: timestamp("createdAt", { mode: "date" }).defaultNow().notNull(),
  updatedAt: timestamp("updatedAt", { mode: "date" }).defaultNow().notNull(),
});

export type ProviderProfile = typeof providerProfiles.$inferSelect;
export type InsertProviderProfile = typeof providerProfiles.$inferInsert;

export const providerCategories = pgTable(
  "providerCategories",
  {
    id: serial("id").primaryKey(),
    providerId: integer("providerId").notNull().references(() => providerProfiles.id, { onDelete: "cascade" }),
    subcategoryId: integer("subcategoryId").notNull().references(() => subcategories.id, { onDelete: "cascade" }),
  },
  t => [unique("uq_provider_subcat").on(t.providerId, t.subcategoryId)]
);

export type ProviderCategory = typeof providerCategories.$inferSelect;

export const providerCities = pgTable(
  "providerCities",
  {
    id: serial("id").primaryKey(),
    providerId: integer("providerId").notNull().references(() => providerProfiles.id, { onDelete: "cascade" }),
    cityId: integer("cityId").notNull().references(() => cities.id, { onDelete: "cascade" }),
  },
  t => [unique("uq_provider_city").on(t.providerId, t.cityId)]
);

export type ProviderCity = typeof providerCities.$inferSelect;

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
  deadlineStartDate: timestamp("deadlineStartDate", { mode: "date" }),
  deadlineEndDate: timestamp("deadlineEndDate", { mode: "date" }),
  urgency: urgencyEnum().default("medium"),
  status: requestStatusEnum().default("open").notNull(),
  contactName: varchar("contactName", { length: 120 }).notNull(),
  contactEmail: varchar("contactEmail", { length: 320 }).notNull(),
  contactPreference: contactPreferenceEnum().default("phone").notNull(),
  contactPhone: varchar("contactPhone", { length: 30 }).notNull(),
  contactPhoneAlt: varchar("contactPhoneAlt", { length: 30 }),
  contactPhoneVerifiedAt: timestamp("contactPhoneVerifiedAt", { mode: "date" }),
  requestConfirmationStatus: requestConfirmationStatusEnum().default("pending").notNull(),
  requestConfirmationSentAt: timestamp("requestConfirmationSentAt", { mode: "date" }),
  honeypot: varchar("honeypot", { length: 100 }),
  createdAt: timestamp("createdAt", { mode: "date" }).defaultNow().notNull(),
  updatedAt: timestamp("updatedAt", { mode: "date" }).defaultNow().notNull(),
});

export type ServiceRequest = typeof serviceRequests.$inferSelect;
export type InsertServiceRequest = typeof serviceRequests.$inferInsert;

export const phoneVerifications = pgTable("phoneVerifications", {
  id: serial("id").primaryKey(),
  phone: varchar("phone", { length: 30 }).notNull(),
  purpose: phoneVerificationPurposeEnum().notNull(),
  verificationCode: varchar("verificationCode", { length: 10 }).notNull(),
  verificationToken: varchar("verificationToken", { length: 64 }).notNull().unique(),
  expiresAt: timestamp("expiresAt", { mode: "date" }).notNull(),
  verifiedAt: timestamp("verifiedAt", { mode: "date" }),
  consumedAt: timestamp("consumedAt", { mode: "date" }),
  createdAt: timestamp("createdAt", { mode: "date" }).defaultNow().notNull(),
});

export type PhoneVerification = typeof phoneVerifications.$inferSelect;

export const leadUnlocks = pgTable(
  "leadUnlocks",
  {
    id: serial("id").primaryKey(),
    providerId: integer("providerId").notNull().references(() => providerProfiles.id, { onDelete: "cascade" }),
    requestId: integer("requestId").notNull().references(() => serviceRequests.id, { onDelete: "cascade" }),
    tokensSpent: integer("tokensSpent").notNull(),
    unlockedAt: timestamp("unlockedAt", { mode: "date" }).defaultNow().notNull(),
  },
  t => [unique("uq_lead_unlock").on(t.providerId, t.requestId)]
);

export type LeadUnlock = typeof leadUnlocks.$inferSelect;

export const tokenTransactions = pgTable("tokenTransactions", {
  id: serial("id").primaryKey(),
  providerId: integer("providerId").notNull().references(() => providerProfiles.id, { onDelete: "cascade" }),
  delta: integer("delta").notNull(),
  reason: varchar("reason", { length: 200 }).notNull(),
  createdAt: timestamp("createdAt", { mode: "date" }).defaultNow().notNull(),
});

export type TokenTransaction = typeof tokenTransactions.$inferSelect;

export const reviews = pgTable("reviews", {
  id: serial("id").primaryKey(),
  providerId: integer("providerId").notNull().references(() => providerProfiles.id, { onDelete: "cascade" }),
  customerId: integer("customerId").references(() => users.id, { onDelete: "set null" }),
  requestId: integer("requestId").references(() => serviceRequests.id, { onDelete: "set null" }),
  rating: integer("rating").notNull(),
  comment: text("comment"),
  createdAt: timestamp("createdAt", { mode: "date" }).defaultNow().notNull(),
});

export type Review = typeof reviews.$inferSelect;

export const notifications = pgTable("notifications", {
  id: serial("id").primaryKey(),
  userId: integer("userId").notNull().references(() => users.id, { onDelete: "cascade" }),
  title: varchar("title", { length: 200 }).notNull(),
  body: text("body"),
  type: notificationTypeEnum().default("system").notNull(),
  isRead: boolean("isRead").default(false).notNull(),
  relatedId: integer("relatedId"),
  createdAt: timestamp("createdAt", { mode: "date" }).defaultNow().notNull(),
});

export type Notification = typeof notifications.$inferSelect;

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
  createdAt: timestamp("createdAt", { mode: "date" }).defaultNow().notNull(),
});

export type ServiceRequestImage = typeof serviceRequestImages.$inferSelect;
