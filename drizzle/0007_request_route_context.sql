ALTER TABLE `serviceRequests`
  ADD COLUMN `fromCity` varchar(120),
  ADD COLUMN `fromPostalCode` varchar(10),
  ADD COLUMN `toCity` varchar(120),
  ADD COLUMN `toPostalCode` varchar(10);
