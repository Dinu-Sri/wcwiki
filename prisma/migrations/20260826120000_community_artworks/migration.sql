-- Additive community artwork tables for the mobile app.
-- Does not alter encyclopedia Painting / Artist rows.

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'CommunityVisibility') THEN
        CREATE TYPE "CommunityVisibility" AS ENUM ('PUBLIC', 'UNLISTED', 'PRIVATE');
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'CommunityArtworkStatus') THEN
        CREATE TYPE "CommunityArtworkStatus" AS ENUM ('PUBLISHED', 'HIDDEN');
    END IF;
END $$;

CREATE TABLE IF NOT EXISTS "CommunityArtwork" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "note" TEXT,
    "imageUrl" TEXT NOT NULL,
    "thumbnailUrl" TEXT NOT NULL,
    "width" INTEGER,
    "height" INTEGER,
    "techniques" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "visibility" "CommunityVisibility" NOT NULL DEFAULT 'PUBLIC',
    "status" "CommunityArtworkStatus" NOT NULL DEFAULT 'PUBLISHED',
    "featured" BOOLEAN NOT NULL DEFAULT false,
    "authorId" TEXT NOT NULL,
    "referenceId" TEXT,
    "appreciateCount" INTEGER NOT NULL DEFAULT 0,
    "saveCount" INTEGER NOT NULL DEFAULT 0,
    "publishedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CommunityArtwork_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "CommunityArtwork_slug_key" ON "CommunityArtwork"("slug");
CREATE INDEX IF NOT EXISTS "CommunityArtwork_status_visibility_publishedAt_idx" ON "CommunityArtwork"("status", "visibility", "publishedAt");
CREATE INDEX IF NOT EXISTS "CommunityArtwork_authorId_publishedAt_idx" ON "CommunityArtwork"("authorId", "publishedAt");
CREATE INDEX IF NOT EXISTS "CommunityArtwork_featured_publishedAt_idx" ON "CommunityArtwork"("featured", "publishedAt");
CREATE INDEX IF NOT EXISTS "CommunityArtwork_referenceId_idx" ON "CommunityArtwork"("referenceId");

CREATE TABLE IF NOT EXISTS "CommunityAppreciate" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "artworkId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CommunityAppreciate_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "CommunityAppreciate_userId_artworkId_key" ON "CommunityAppreciate"("userId", "artworkId");
CREATE INDEX IF NOT EXISTS "CommunityAppreciate_artworkId_idx" ON "CommunityAppreciate"("artworkId");

CREATE TABLE IF NOT EXISTS "CommunitySave" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "artworkId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CommunitySave_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "CommunitySave_userId_artworkId_key" ON "CommunitySave"("userId", "artworkId");
CREATE INDEX IF NOT EXISTS "CommunitySave_userId_idx" ON "CommunitySave"("userId");
CREATE INDEX IF NOT EXISTS "CommunitySave_artworkId_idx" ON "CommunitySave"("artworkId");

CREATE TABLE IF NOT EXISTS "CommunityReport" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "artworkId" TEXT NOT NULL,
    "reason" TEXT NOT NULL,
    "details" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CommunityReport_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "CommunityReport_artworkId_createdAt_idx" ON "CommunityReport"("artworkId", "createdAt");
CREATE INDEX IF NOT EXISTS "CommunityReport_userId_idx" ON "CommunityReport"("userId");

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'CommunityArtwork_authorId_fkey') THEN
        ALTER TABLE "CommunityArtwork"
        ADD CONSTRAINT "CommunityArtwork_authorId_fkey"
        FOREIGN KEY ("authorId") REFERENCES "User"("id")
        ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'CommunityArtwork_referenceId_fkey') THEN
        ALTER TABLE "CommunityArtwork"
        ADD CONSTRAINT "CommunityArtwork_referenceId_fkey"
        FOREIGN KEY ("referenceId") REFERENCES "PaintingReference"("id")
        ON DELETE SET NULL ON UPDATE CASCADE;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'CommunityAppreciate_userId_fkey') THEN
        ALTER TABLE "CommunityAppreciate"
        ADD CONSTRAINT "CommunityAppreciate_userId_fkey"
        FOREIGN KEY ("userId") REFERENCES "User"("id")
        ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'CommunityAppreciate_artworkId_fkey') THEN
        ALTER TABLE "CommunityAppreciate"
        ADD CONSTRAINT "CommunityAppreciate_artworkId_fkey"
        FOREIGN KEY ("artworkId") REFERENCES "CommunityArtwork"("id")
        ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'CommunitySave_userId_fkey') THEN
        ALTER TABLE "CommunitySave"
        ADD CONSTRAINT "CommunitySave_userId_fkey"
        FOREIGN KEY ("userId") REFERENCES "User"("id")
        ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'CommunitySave_artworkId_fkey') THEN
        ALTER TABLE "CommunitySave"
        ADD CONSTRAINT "CommunitySave_artworkId_fkey"
        FOREIGN KEY ("artworkId") REFERENCES "CommunityArtwork"("id")
        ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'CommunityReport_userId_fkey') THEN
        ALTER TABLE "CommunityReport"
        ADD CONSTRAINT "CommunityReport_userId_fkey"
        FOREIGN KEY ("userId") REFERENCES "User"("id")
        ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'CommunityReport_artworkId_fkey') THEN
        ALTER TABLE "CommunityReport"
        ADD CONSTRAINT "CommunityReport_artworkId_fkey"
        FOREIGN KEY ("artworkId") REFERENCES "CommunityArtwork"("id")
        ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
END $$;
