ALTER TABLE "serviceRequests" ADD COLUMN "deadlineStartDate" timestamp;--> statement-breakpoint
ALTER TABLE "serviceRequests" ADD COLUMN "deadlineEndDate" timestamp;--> statement-breakpoint
UPDATE "serviceRequests"
SET
  "deadlineStartDate" = "preferredDate",
  "deadlineEndDate" = "preferredDate"
WHERE "preferredDate" IS NOT NULL;--> statement-breakpoint
ALTER TABLE "serviceRequests" DROP COLUMN "preferredDate";
