CREATE TABLE `serviceRequestImages` (
  `id` int AUTO_INCREMENT NOT NULL,
  `requestId` int,
  `uploadToken` varchar(64) NOT NULL,
  `storageKey` varchar(255) NOT NULL,
  `url` varchar(500) NOT NULL,
  `mimeType` varchar(50) NOT NULL,
  `sizeBytes` int NOT NULL,
  `originalName` varchar(255),
  `sortOrder` int NOT NULL DEFAULT 0,
  `createdAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT `serviceRequestImages_id` PRIMARY KEY(`id`),
  CONSTRAINT `serviceRequestImages_uploadToken_unique` UNIQUE(`uploadToken`),
  CONSTRAINT `serviceRequestImages_requestId_serviceRequests_id_fk`
    FOREIGN KEY (`requestId`) REFERENCES `serviceRequests`(`id`) ON DELETE cascade
);
