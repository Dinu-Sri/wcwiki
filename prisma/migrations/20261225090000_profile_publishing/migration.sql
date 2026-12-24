-- CreateEnum
CREATE TYPE "ProfileReportKind" AS ENUM ('MISTAKE', 'REMOVE_IMAGE');

-- CreateEnum
CREATE TYPE "ProfileReportStatus" AS ENUM ('OPEN', 'CLOSED');

-- AlterTable
ALTER TABLE "ArtistProfile" ADD COLUMN     "artistBefore" JSONB,
ADD COLUMN     "firstPublishedAt" TIMESTAMP(3),
ADD COLUMN     "published" JSONB,
ADD COLUMN     "publishedAt" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "ProfileImage" ADD COLUMN     "cover" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "hiddenAt" TIMESTAMP(3),
ADD COLUMN     "keptAt" TIMESTAMP(3);

-- CreateTable
CREATE TABLE "ProfileReport" (
    "id" TEXT NOT NULL,
    "profileId" TEXT NOT NULL,
    "imageId" TEXT,
    "kind" "ProfileReportKind" NOT NULL,
    "message" TEXT NOT NULL,
    "name" TEXT,
    "email" TEXT,
    "status" "ProfileReportStatus" NOT NULL DEFAULT 'OPEN',
    "handledById" TEXT,
    "handledAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ProfileReport_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ProfileReport_status_createdAt_idx" ON "ProfileReport"("status", "createdAt");

-- CreateIndex
CREATE INDEX "ProfileReport_profileId_idx" ON "ProfileReport"("profileId");

-- AddForeignKey
ALTER TABLE "ProfileReport" ADD CONSTRAINT "ProfileReport_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "ArtistProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProfileReport" ADD CONSTRAINT "ProfileReport_handledById_fkey" FOREIGN KEY ("handledById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

