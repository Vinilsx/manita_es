CREATE TYPE "public"."notification_type" AS ENUM('new_lead', 'token_added', 'lead_unlocked', 'system');--> statement-breakpoint
CREATE TYPE "public"."request_confirmation_status" AS ENUM('pending', 'sent', 'failed');--> statement-breakpoint
CREATE TYPE "public"."request_status" AS ENUM('open', 'in_progress', 'closed', 'cancelled');--> statement-breakpoint
CREATE TYPE "public"."request_urgency" AS ENUM('low', 'medium', 'high');--> statement-breakpoint
CREATE TYPE "public"."user_role" AS ENUM('user', 'admin', 'provider', 'customer');--> statement-breakpoint
CREATE TABLE "categories" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" varchar(120) NOT NULL,
	"slug" varchar(120) NOT NULL,
	"icon" varchar(80),
	"description" text,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "categories_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "cities" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" varchar(120) NOT NULL,
	"province" varchar(120),
	"community" varchar(120),
	"countryCode" varchar(4) DEFAULT 'ES' NOT NULL
);
--> statement-breakpoint
CREATE TABLE "leadUnlocks" (
	"id" serial PRIMARY KEY NOT NULL,
	"providerId" integer NOT NULL,
	"requestId" integer NOT NULL,
	"tokensSpent" integer NOT NULL,
	"unlockedAt" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "uq_lead_unlock" UNIQUE("providerId","requestId")
);
--> statement-breakpoint
CREATE TABLE "notifications" (
	"id" serial PRIMARY KEY NOT NULL,
	"userId" integer NOT NULL,
	"title" varchar(200) NOT NULL,
	"body" text,
	"type" "notification_type" DEFAULT 'system' NOT NULL,
	"isRead" boolean DEFAULT false NOT NULL,
	"relatedId" integer,
	"createdAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "providerCategories" (
	"id" serial PRIMARY KEY NOT NULL,
	"providerId" integer NOT NULL,
	"subcategoryId" integer NOT NULL,
	CONSTRAINT "uq_provider_subcat" UNIQUE("providerId","subcategoryId")
);
--> statement-breakpoint
CREATE TABLE "providerCities" (
	"id" serial PRIMARY KEY NOT NULL,
	"providerId" integer NOT NULL,
	"cityId" integer NOT NULL,
	CONSTRAINT "uq_provider_city" UNIQUE("providerId","cityId")
);
--> statement-breakpoint
CREATE TABLE "providerProfiles" (
	"id" serial PRIMARY KEY NOT NULL,
	"userId" integer NOT NULL,
	"bio" text,
	"phone" varchar(30),
	"avatarUrl" text,
	"tokenBalance" integer DEFAULT 0 NOT NULL,
	"isVerified" boolean DEFAULT false NOT NULL,
	"avgRating" real DEFAULT 0,
	"totalReviews" integer DEFAULT 0 NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "providerProfiles_userId_unique" UNIQUE("userId")
);
--> statement-breakpoint
CREATE TABLE "reviews" (
	"id" serial PRIMARY KEY NOT NULL,
	"providerId" integer NOT NULL,
	"customerId" integer,
	"requestId" integer,
	"rating" integer NOT NULL,
	"comment" text,
	"createdAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "serviceRequestImages" (
	"id" serial PRIMARY KEY NOT NULL,
	"requestId" integer,
	"uploadToken" varchar(64) NOT NULL,
	"storageKey" varchar(255) NOT NULL,
	"url" varchar(500) NOT NULL,
	"mimeType" varchar(50) NOT NULL,
	"sizeBytes" integer NOT NULL,
	"originalName" varchar(255),
	"sortOrder" integer DEFAULT 0 NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "serviceRequestImages_uploadToken_unique" UNIQUE("uploadToken")
);
--> statement-breakpoint
CREATE TABLE "serviceRequests" (
	"id" serial PRIMARY KEY NOT NULL,
	"customerId" integer,
	"categoryId" integer NOT NULL,
	"subcategoryId" integer NOT NULL,
	"cityId" integer NOT NULL,
	"fromCity" varchar(120),
	"fromPostalCode" varchar(10),
	"toCity" varchar(120),
	"toPostalCode" varchar(10),
	"title" varchar(200) NOT NULL,
	"description" text NOT NULL,
	"preferredDate" timestamp,
	"urgency" "request_urgency" DEFAULT 'medium',
	"status" "request_status" DEFAULT 'open' NOT NULL,
	"contactName" varchar(120) NOT NULL,
	"contactEmail" varchar(320) NOT NULL,
	"contactPhone" varchar(30) NOT NULL,
	"contactPhoneAlt" varchar(30),
	"requestConfirmationStatus" "request_confirmation_status" DEFAULT 'pending' NOT NULL,
	"requestConfirmationSentAt" timestamp,
	"honeypot" varchar(100),
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "subcategories" (
	"id" serial PRIMARY KEY NOT NULL,
	"categoryId" integer NOT NULL,
	"name" varchar(120) NOT NULL,
	"slug" varchar(120) NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "subcategories_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "tokenTransactions" (
	"id" serial PRIMARY KEY NOT NULL,
	"providerId" integer NOT NULL,
	"delta" integer NOT NULL,
	"reason" varchar(200) NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" serial PRIMARY KEY NOT NULL,
	"openId" varchar(64) NOT NULL,
	"name" text,
	"email" varchar(320),
	"loginMethod" varchar(128),
	"role" "user_role" DEFAULT 'user' NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL,
	"lastSignedIn" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "users_openId_unique" UNIQUE("openId")
);
--> statement-breakpoint
ALTER TABLE "leadUnlocks" ADD CONSTRAINT "leadUnlocks_providerId_providerProfiles_id_fk" FOREIGN KEY ("providerId") REFERENCES "public"."providerProfiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "leadUnlocks" ADD CONSTRAINT "leadUnlocks_requestId_serviceRequests_id_fk" FOREIGN KEY ("requestId") REFERENCES "public"."serviceRequests"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_userId_users_id_fk" FOREIGN KEY ("userId") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "providerCategories" ADD CONSTRAINT "providerCategories_providerId_providerProfiles_id_fk" FOREIGN KEY ("providerId") REFERENCES "public"."providerProfiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "providerCategories" ADD CONSTRAINT "providerCategories_subcategoryId_subcategories_id_fk" FOREIGN KEY ("subcategoryId") REFERENCES "public"."subcategories"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "providerCities" ADD CONSTRAINT "providerCities_providerId_providerProfiles_id_fk" FOREIGN KEY ("providerId") REFERENCES "public"."providerProfiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "providerCities" ADD CONSTRAINT "providerCities_cityId_cities_id_fk" FOREIGN KEY ("cityId") REFERENCES "public"."cities"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "providerProfiles" ADD CONSTRAINT "providerProfiles_userId_users_id_fk" FOREIGN KEY ("userId") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reviews" ADD CONSTRAINT "reviews_providerId_providerProfiles_id_fk" FOREIGN KEY ("providerId") REFERENCES "public"."providerProfiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reviews" ADD CONSTRAINT "reviews_customerId_users_id_fk" FOREIGN KEY ("customerId") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reviews" ADD CONSTRAINT "reviews_requestId_serviceRequests_id_fk" FOREIGN KEY ("requestId") REFERENCES "public"."serviceRequests"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "serviceRequestImages" ADD CONSTRAINT "serviceRequestImages_requestId_serviceRequests_id_fk" FOREIGN KEY ("requestId") REFERENCES "public"."serviceRequests"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "serviceRequests" ADD CONSTRAINT "serviceRequests_customerId_users_id_fk" FOREIGN KEY ("customerId") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "serviceRequests" ADD CONSTRAINT "serviceRequests_categoryId_categories_id_fk" FOREIGN KEY ("categoryId") REFERENCES "public"."categories"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "serviceRequests" ADD CONSTRAINT "serviceRequests_subcategoryId_subcategories_id_fk" FOREIGN KEY ("subcategoryId") REFERENCES "public"."subcategories"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "serviceRequests" ADD CONSTRAINT "serviceRequests_cityId_cities_id_fk" FOREIGN KEY ("cityId") REFERENCES "public"."cities"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "subcategories" ADD CONSTRAINT "subcategories_categoryId_categories_id_fk" FOREIGN KEY ("categoryId") REFERENCES "public"."categories"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tokenTransactions" ADD CONSTRAINT "tokenTransactions_providerId_providerProfiles_id_fk" FOREIGN KEY ("providerId") REFERENCES "public"."providerProfiles"("id") ON DELETE cascade ON UPDATE no action;
