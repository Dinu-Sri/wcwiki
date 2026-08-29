-- Additive community moderation: blocks, richer reports, community admin role.

ALTER TYPE "UserRole" ADD VALUE IF NOT EXISTS 'COMMUNITY_ADMIN';

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'CommunityReportTarget') THEN
        CREATE TYPE "CommunityReportTarget" AS ENUM ('ARTWORK', 'COMMENT', 'USER');
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'CommunityReportStatus') THEN
        CREATE TYPE "CommunityReportStatus" AS ENUM ('OPEN', 'ACTIONED', 'DISMISSED');
    END IF;
END $$;

ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "acceptedTermsAt" TIMESTAMP(3);
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "suspendedAt" TIMESTAMP(3);

ALTER TABLE "CommunityReport" ALTER COLUMN "artworkId" DROP NOT NULL;
ALTER TABLE "CommunityReport" ADD COLUMN IF NOT EXISTS "commentId" TEXT;
ALTER TABLE "CommunityReport" ADD COLUMN IF NOT EXISTS "reportedUserId" TEXT;
ALTER TABLE "CommunityReport" ADD COLUMN IF NOT EXISTS "targetType" "CommunityReportTarget" NOT NULL DEFAULT 'ARTWORK';
ALTER TABLE "CommunityReport" ADD COLUMN IF NOT EXISTS "status" "CommunityReportStatus" NOT NULL DEFAULT 'OPEN';
ALTER TABLE "CommunityReport" ADD COLUMN IF NOT EXISTS "reviewedById" TEXT;
ALTER TABLE "CommunityReport" ADD COLUMN IF NOT EXISTS "reviewedAt" TIMESTAMP(3);
ALTER TABLE "CommunityReport" ADD COLUMN IF NOT EXISTS "resolution" TEXT;

CREATE INDEX IF NOT EXISTS "CommunityReport_status_createdAt_idx" ON "CommunityReport"("status", "createdAt");
CREATE INDEX IF NOT EXISTS "CommunityReport_reportedUserId_idx" ON "CommunityReport"("reportedUserId");

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'CommunityReport_commentId_fkey') THEN
        ALTER TABLE "CommunityReport"
        ADD CONSTRAINT "CommunityReport_commentId_fkey"
        FOREIGN KEY ("commentId") REFERENCES "CommunityComment"("id")
        ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'CommunityReport_reportedUserId_fkey') THEN
        ALTER TABLE "CommunityReport"
        ADD CONSTRAINT "CommunityReport_reportedUserId_fkey"
        FOREIGN KEY ("reportedUserId") REFERENCES "User"("id")
        ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'CommunityReport_reviewedById_fkey') THEN
        ALTER TABLE "CommunityReport"
        ADD CONSTRAINT "CommunityReport_reviewedById_fkey"
        FOREIGN KEY ("reviewedById") REFERENCES "User"("id")
        ON DELETE SET NULL ON UPDATE CASCADE;
    END IF;
END $$;

CREATE TABLE IF NOT EXISTS "CommunityBlock" (
    "id" TEXT NOT NULL,
    "blockerId" TEXT NOT NULL,
    "blockedId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CommunityBlock_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "CommunityBlock_blockerId_blockedId_key"
  ON "CommunityBlock"("blockerId", "blockedId");
CREATE INDEX IF NOT EXISTS "CommunityBlock_blockedId_idx" ON "CommunityBlock"("blockedId");

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'CommunityBlock_blockerId_fkey') THEN
        ALTER TABLE "CommunityBlock"
        ADD CONSTRAINT "CommunityBlock_blockerId_fkey"
        FOREIGN KEY ("blockerId") REFERENCES "User"("id")
        ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'CommunityBlock_blockedId_fkey') THEN
        ALTER TABLE "CommunityBlock"
        ADD CONSTRAINT "CommunityBlock_blockedId_fkey"
        FOREIGN KEY ("blockedId") REFERENCES "User"("id")
        ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
END $$;
