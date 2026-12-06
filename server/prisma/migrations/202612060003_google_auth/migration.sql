-- AlterTable
ALTER TABLE "Customer" ADD COLUMN     "passwordEnabled" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "supabaseUserId" TEXT;

-- AlterTable
ALTER TABLE "Session" ADD COLUMN     "authProvider" TEXT NOT NULL DEFAULT 'password',
ADD COLUMN     "authenticatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- CreateTable
CREATE TABLE "OAuthAttempt" (
    "tokenHash" TEXT NOT NULL,
    "verifier" TEXT NOT NULL,
    "intent" TEXT NOT NULL,
    "customerId" TEXT,
    "sessionHash" TEXT,
    "expiresAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "OAuthAttempt_pkey" PRIMARY KEY ("tokenHash")
);

-- CreateIndex
CREATE INDEX "OAuthAttempt_expiresAt_idx" ON "OAuthAttempt"("expiresAt");

-- CreateIndex
CREATE UNIQUE INDEX "Customer_supabaseUserId_key" ON "Customer"("supabaseUserId");
