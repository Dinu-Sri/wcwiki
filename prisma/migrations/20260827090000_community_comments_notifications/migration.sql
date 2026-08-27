-- Additive comments + notification types for community paintings.

ALTER TABLE "CommunityArtwork" ADD COLUMN IF NOT EXISTS "commentCount" INTEGER NOT NULL DEFAULT 0;

CREATE TABLE IF NOT EXISTS "CommunityComment" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "artworkId" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CommunityComment_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "CommunityComment_artworkId_createdAt_idx"
  ON "CommunityComment"("artworkId", "createdAt");
CREATE INDEX IF NOT EXISTS "CommunityComment_userId_idx"
  ON "CommunityComment"("userId");

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'CommunityComment_userId_fkey') THEN
        ALTER TABLE "CommunityComment"
        ADD CONSTRAINT "CommunityComment_userId_fkey"
        FOREIGN KEY ("userId") REFERENCES "User"("id")
        ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'CommunityComment_artworkId_fkey') THEN
        ALTER TABLE "CommunityComment"
        ADD CONSTRAINT "CommunityComment_artworkId_fkey"
        FOREIGN KEY ("artworkId") REFERENCES "CommunityArtwork"("id")
        ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
END $$;

ALTER TYPE "NotificationType" ADD VALUE IF NOT EXISTS 'COMMUNITY_FOLLOW';
ALTER TYPE "NotificationType" ADD VALUE IF NOT EXISTS 'COMMUNITY_FOLLOW_PUBLISH';
ALTER TYPE "NotificationType" ADD VALUE IF NOT EXISTS 'COMMUNITY_COMMENT';
