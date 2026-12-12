CREATE TABLE "CounsellingRequest" (
    "id" TEXT NOT NULL,
    "reference" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "program" TEXT,
    "department" TEXT,
    "question" TEXT,
    "preferredContact" TEXT NOT NULL DEFAULT 'PHONE',
    "status" TEXT NOT NULL DEFAULT 'NEW',
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "CounsellingRequest_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "CounsellingRequest_reference_key" ON "CounsellingRequest"("reference");
CREATE INDEX "CounsellingRequest_status_createdAt_idx" ON "CounsellingRequest"("status", "createdAt");
CREATE INDEX "CounsellingRequest_email_idx" ON "CounsellingRequest"("email");
