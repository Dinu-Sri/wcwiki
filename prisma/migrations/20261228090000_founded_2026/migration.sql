-- wcWIKI was founded in 2026. 2025 was only the old default, so a year that staff typed stays.
ALTER TABLE "SiteSettings" ALTER COLUMN "foundedYear" SET DEFAULT 2026;
UPDATE "SiteSettings" SET "foundedYear" = 2026 WHERE "foundedYear" = 2025;
