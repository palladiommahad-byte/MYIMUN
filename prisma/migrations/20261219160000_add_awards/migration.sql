-- AlterTable
ALTER TABLE "Certificate" ADD COLUMN "type" TEXT NOT NULL DEFAULT 'participation';
ALTER TABLE "Certificate" ADD COLUMN "committee" TEXT;
ALTER TABLE "Certificate" ADD COLUMN "country" TEXT;

-- DropIndex
DROP INDEX "Certificate_registrationId_eventDate_key";

-- CreateIndex
CREATE UNIQUE INDEX "Certificate_registrationId_eventDate_type_key" ON "Certificate"("registrationId", "eventDate", "type");

-- CreateTable
CREATE TABLE "Award" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "registrationId" INTEGER NOT NULL,
    "type" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateIndex
CREATE UNIQUE INDEX "Award_registrationId_type_key" ON "Award"("registrationId", "type");
