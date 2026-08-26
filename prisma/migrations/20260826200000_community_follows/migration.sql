-- Additive follow graph for community members.

CREATE TABLE IF NOT EXISTS "CommunityFollow" (
    "id" TEXT NOT NULL,
    "followerId" TEXT NOT NULL,
    "followingId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CommunityFollow_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "CommunityFollow_followerId_followingId_key"
  ON "CommunityFollow"("followerId", "followingId");
CREATE INDEX IF NOT EXISTS "CommunityFollow_followingId_createdAt_idx"
  ON "CommunityFollow"("followingId", "createdAt");
CREATE INDEX IF NOT EXISTS "CommunityFollow_followerId_createdAt_idx"
  ON "CommunityFollow"("followerId", "createdAt");

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'CommunityFollow_followerId_fkey') THEN
        ALTER TABLE "CommunityFollow"
        ADD CONSTRAINT "CommunityFollow_followerId_fkey"
        FOREIGN KEY ("followerId") REFERENCES "User"("id")
        ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'CommunityFollow_followingId_fkey') THEN
        ALTER TABLE "CommunityFollow"
        ADD CONSTRAINT "CommunityFollow_followingId_fkey"
        FOREIGN KEY ("followingId") REFERENCES "User"("id")
        ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
END $$;
