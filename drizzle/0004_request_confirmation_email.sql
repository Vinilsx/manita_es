ALTER TABLE `serviceRequests`
  ADD COLUMN `requestConfirmationStatus` enum('pending','sent','failed') NOT NULL DEFAULT 'pending',
  ADD COLUMN `requestConfirmationSentAt` timestamp NULL;
