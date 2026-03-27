CREATE TYPE "public"."contact_preference" AS ENUM('email', 'phone', 'whatsapp');--> statement-breakpoint
CREATE TYPE "public"."phone_verification_purpose" AS ENUM('request_contact', 'provider_signup');--> statement-breakpoint
CREATE TABLE "phoneVerifications" (
	"id" serial PRIMARY KEY NOT NULL,
	"phone" varchar(30) NOT NULL,
	"purpose" "phone_verification_purpose" NOT NULL,
	"verificationCode" varchar(10) NOT NULL,
	"verificationToken" varchar(64) NOT NULL,
	"expiresAt" timestamp NOT NULL,
	"verifiedAt" timestamp,
	"consumedAt" timestamp,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "phoneVerifications_verificationToken_unique" UNIQUE("verificationToken")
);
--> statement-breakpoint
ALTER TABLE "serviceRequests" ADD COLUMN "contactPreference" "contact_preference" DEFAULT 'phone' NOT NULL;--> statement-breakpoint
ALTER TABLE "serviceRequests" ADD COLUMN "contactPhoneVerifiedAt" timestamp;
