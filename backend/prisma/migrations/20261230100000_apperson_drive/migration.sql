-- the short street name on the website is now Apperson Drive; a name that was already changed in the admin panel stays as it is
ALTER TABLE "site_settings" ALTER COLUMN "streetShort" SET DEFAULT 'Apperson Drive';
UPDATE "site_settings" SET "streetShort" = 'Apperson Drive' WHERE "streetShort" = 'Electric Rd';
