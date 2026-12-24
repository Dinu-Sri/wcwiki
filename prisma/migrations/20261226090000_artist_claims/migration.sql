-- CreateEnum
CREATE TYPE "ClaimProof" AS ENUM ('WEBSITE_CODE', 'ACCOUNT_MESSAGE', 'WEBSITE_EMAIL', 'REPRESENTATIVE');

-- CreateEnum
CREATE TYPE "ArtistRequestKind" AS ENUM ('NEW_FACT', 'DISPUTE');

-- CreateEnum
CREATE TYPE "ArtistRequestStatus" AS ENUM ('OPEN', 'ACCEPTED', 'DECLINED');

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "NotificationType" ADD VALUE 'ARTIST_CLAIM';
ALTER TYPE "NotificationType" ADD VALUE 'ARTIST_REQUEST';

-- AlterTable
ALTER TABLE "ArtistClaim" ADD COLUMN     "code" TEXT,
ADD COLUMN     "correction" TEXT,
ADD COLUMN     "proof" "ClaimProof",
ADD COLUMN     "proofUrl" TEXT,
ADD COLUMN     "reviewNote" TEXT,
ADD COLUMN     "reviewedAt" TIMESTAMP(3),
ADD COLUMN     "reviewedById" TEXT;

-- AlterTable
ALTER TABLE "ArtistProfile" ADD COLUMN     "artistPart" JSONB,
ADD COLUMN     "artistPartAt" TIMESTAMP(3),
ADD COLUMN     "artistPartBy" TEXT;

-- AlterTable
ALTER TABLE "ProfileChange" ADD COLUMN     "artistUserId" TEXT;

-- AlterTable
ALTER TABLE "ProfileImage" ADD COLUMN     "artistUserId" TEXT,
ADD COLUMN     "removedAt" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "SiteSettings" ADD COLUMN     "contactEmail" TEXT;

-- CreateTable
CREATE TABLE "ArtistRequest" (
    "id" TEXT NOT NULL,
    "profileId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "kind" "ArtistRequestKind" NOT NULL,
    "factId" TEXT,
    "factKind" "FactKind",
    "value" JSONB,
    "message" TEXT NOT NULL,
    "proofUrl" TEXT,
    "status" "ArtistRequestStatus" NOT NULL DEFAULT 'OPEN',
    "answer" TEXT,
    "answeredById" TEXT,
    "answeredAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ArtistRequest_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ArtistRequest_status_createdAt_idx" ON "ArtistRequest"("status", "createdAt");

-- CreateIndex
CREATE INDEX "ArtistRequest_profileId_idx" ON "ArtistRequest"("profileId");

-- AddForeignKey
ALTER TABLE "ArtistClaim" ADD CONSTRAINT "ArtistClaim_reviewedById_fkey" FOREIGN KEY ("reviewedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ArtistRequest" ADD CONSTRAINT "ArtistRequest_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "ArtistProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ArtistRequest" ADD CONSTRAINT "ArtistRequest_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ArtistRequest" ADD CONSTRAINT "ArtistRequest_answeredById_fkey" FOREIGN KEY ("answeredById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

