-- CreateEnum
CREATE TYPE "ProfileKind" AS ENUM ('HISTORICAL', 'LIVING');

-- CreateEnum
CREATE TYPE "ProfileState" AS ENUM ('DRAFT', 'IN_REVIEW', 'PUBLISHED');

-- CreateEnum
CREATE TYPE "SourceLevel" AS ENUM ('OFFICIAL', 'BOOK', 'PRESS', 'ARTIST', 'LEAD');

-- CreateEnum
CREATE TYPE "FactKind" AS ENUM ('NAME', 'BIRTH', 'DEATH', 'NATIONALITY', 'RESIDENCE', 'TRAINING', 'MEMBERSHIP', 'AWARD', 'EXHIBITION', 'COLLECTION', 'BOOK', 'PRESS', 'TEACHING', 'TECHNIQUE', 'EVENT', 'LINK');

-- CreateEnum
CREATE TYPE "FactStatus" AS ENUM ('PROPOSED', 'APPROVED', 'REJECTED');

-- CreateEnum
CREATE TYPE "EvidenceStance" AS ENUM ('SUPPORTS', 'CONTRADICTS');

-- CreateEnum
CREATE TYPE "ImageRight" AS ENUM ('PUBLIC_DOMAIN', 'OPEN_LICENCE', 'ARTIST_PROVIDED', 'PERMITTED', 'COMMENTARY');

-- CreateEnum
CREATE TYPE "ProfileImageRole" AS ENUM ('PORTRAIT', 'PAINTING');

-- CreateTable
CREATE TABLE "ArtistProfile" (
    "id" TEXT NOT NULL,
    "artistId" TEXT,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "kind" "ProfileKind" NOT NULL,
    "state" "ProfileState" NOT NULL DEFAULT 'DRAFT',
    "summary" TEXT,
    "biography" JSONB NOT NULL DEFAULT '[]',
    "questions" JSONB NOT NULL DEFAULT '[]',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ArtistProfile_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ProfileSource" (
    "id" TEXT NOT NULL,
    "profileId" TEXT NOT NULL,
    "level" "SourceLevel" NOT NULL,
    "title" TEXT NOT NULL,
    "publisher" TEXT,
    "author" TEXT,
    "url" TEXT,
    "isbn" TEXT,
    "archivedUrl" TEXT,
    "publishedOn" TEXT,
    "readAt" TIMESTAMP(3) NOT NULL,
    "originGroup" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ProfileSource_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ProfileFact" (
    "id" TEXT NOT NULL,
    "profileId" TEXT NOT NULL,
    "kind" "FactKind" NOT NULL,
    "value" JSONB NOT NULL,
    "status" "FactStatus" NOT NULL DEFAULT 'PROPOSED',
    "position" INTEGER NOT NULL DEFAULT 0,
    "approvedById" TEXT,
    "approvedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ProfileFact_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FactEvidence" (
    "id" TEXT NOT NULL,
    "factId" TEXT NOT NULL,
    "sourceId" TEXT NOT NULL,
    "stance" "EvidenceStance" NOT NULL DEFAULT 'SUPPORTS',
    "quote" TEXT NOT NULL,
    "locator" TEXT,
    "originalRecord" BOOLEAN NOT NULL DEFAULT false,
    "otherValue" TEXT,

    CONSTRAINT "FactEvidence_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ProfileImage" (
    "id" TEXT NOT NULL,
    "profileId" TEXT NOT NULL,
    "role" "ProfileImageRole" NOT NULL,
    "right" "ImageRight" NOT NULL,
    "url" TEXT NOT NULL,
    "width" INTEGER NOT NULL,
    "height" INTEGER NOT NULL,
    "title" TEXT NOT NULL,
    "year" INTEGER,
    "credit" TEXT NOT NULL,
    "sourceUrl" TEXT,
    "rightNote" TEXT,
    "note" TEXT,
    "position" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ProfileImage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ProfileChange" (
    "id" TEXT NOT NULL,
    "profileId" TEXT NOT NULL,
    "userId" TEXT,
    "action" TEXT NOT NULL,
    "target" TEXT NOT NULL,
    "before" JSONB,
    "after" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ProfileChange_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ArtistProfile_artistId_key" ON "ArtistProfile"("artistId");

-- CreateIndex
CREATE UNIQUE INDEX "ArtistProfile_slug_key" ON "ArtistProfile"("slug");

-- CreateIndex
CREATE INDEX "ArtistProfile_state_idx" ON "ArtistProfile"("state");

-- CreateIndex
CREATE INDEX "ProfileSource_profileId_idx" ON "ProfileSource"("profileId");

-- CreateIndex
CREATE INDEX "ProfileFact_profileId_kind_idx" ON "ProfileFact"("profileId", "kind");

-- CreateIndex
CREATE INDEX "FactEvidence_sourceId_idx" ON "FactEvidence"("sourceId");

-- CreateIndex
CREATE UNIQUE INDEX "FactEvidence_factId_sourceId_key" ON "FactEvidence"("factId", "sourceId");

-- CreateIndex
CREATE INDEX "ProfileImage_profileId_idx" ON "ProfileImage"("profileId");

-- CreateIndex
CREATE INDEX "ProfileChange_profileId_createdAt_idx" ON "ProfileChange"("profileId", "createdAt");

-- AddForeignKey
ALTER TABLE "ArtistProfile" ADD CONSTRAINT "ArtistProfile_artistId_fkey" FOREIGN KEY ("artistId") REFERENCES "Artist"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProfileSource" ADD CONSTRAINT "ProfileSource_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "ArtistProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProfileFact" ADD CONSTRAINT "ProfileFact_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "ArtistProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProfileFact" ADD CONSTRAINT "ProfileFact_approvedById_fkey" FOREIGN KEY ("approvedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FactEvidence" ADD CONSTRAINT "FactEvidence_factId_fkey" FOREIGN KEY ("factId") REFERENCES "ProfileFact"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FactEvidence" ADD CONSTRAINT "FactEvidence_sourceId_fkey" FOREIGN KEY ("sourceId") REFERENCES "ProfileSource"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProfileImage" ADD CONSTRAINT "ProfileImage_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "ArtistProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProfileChange" ADD CONSTRAINT "ProfileChange_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "ArtistProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProfileChange" ADD CONSTRAINT "ProfileChange_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

