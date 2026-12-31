-- the gallery's address is now 1535 Apperson Dr., Salem, VA 24153; anything already changed in the admin panel stays as it is
ALTER TABLE "site_settings" ALTER COLUMN "addressLine1" SET DEFAULT '1535 Apperson Dr.';
ALTER TABLE "site_settings" ALTER COLUMN "addressLine2" SET DEFAULT 'Salem, VA 24153';
ALTER TABLE "site_settings" ALTER COLUMN "mapsQuery" SET DEFAULT '1535 Apperson Dr, Salem, VA 24153';
UPDATE "site_settings"
  SET "addressLine1" = '1535 Apperson Dr.', "addressLine2" = 'Salem, VA 24153'
  WHERE "addressLine1" = '2214 Unit 1, 2 & 3 Electric Rd' AND "addressLine2" = 'Roanoke, VA 24018';
UPDATE "site_settings" SET "mapsQuery" = '1535 Apperson Dr, Salem, VA 24153' WHERE "mapsQuery" = '2214 Electric Rd, Roanoke, VA 24018';
