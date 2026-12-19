-- AlterTable
ALTER TABLE "ConferenceEvent" ADD COLUMN "certDirector" TEXT;

-- CreateTable
CREATE TABLE "Certificate" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "code" TEXT NOT NULL,
    "registrationId" INTEGER NOT NULL,
    "delegateName" TEXT NOT NULL,
    "eventDate" TEXT NOT NULL,
    "location" TEXT NOT NULL,
    "edition" INTEGER,
    "issuedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateIndex
CREATE UNIQUE INDEX "Certificate_code_key" ON "Certificate"("code");

-- CreateIndex
CREATE UNIQUE INDEX "Certificate_registrationId_eventDate_key" ON "Certificate"("registrationId", "eventDate");
