/*
  Warnings:

  - You are about to drop the `Category` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `Product` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `ProductCategory` table. If the table is not empty, all the data it contains will be lost.

*/
-- CreateEnum
CREATE TYPE "aeon"."AlarmState" AS ENUM ('ALARM', 'OK', 'INSUFFICIENT_DATA');

-- CreateEnum
CREATE TYPE "aeon"."Severity" AS ENUM ('CRITICAL', 'WARNING', 'INFO');

-- CreateEnum
CREATE TYPE "aeon"."AlarmStatus" AS ENUM ('Enabled', 'Disabled');

-- DropForeignKey
ALTER TABLE "aeon"."Product" DROP CONSTRAINT "Product_userId_fkey";

-- DropForeignKey
ALTER TABLE "aeon"."ProductCategory" DROP CONSTRAINT "ProductCategory_categoryId_fkey";

-- DropForeignKey
ALTER TABLE "aeon"."ProductCategory" DROP CONSTRAINT "ProductCategory_productId_fkey";

-- DropTable
DROP TABLE "aeon"."Category";

-- DropTable
DROP TABLE "aeon"."Product";

-- DropTable
DROP TABLE "aeon"."ProductCategory";

-- DropEnum
DROP TYPE "aeon"."Currency";

-- CreateTable
CREATE TABLE "aeon"."Alarm" (
    "id" TEXT NOT NULL,
    "alarmName" TEXT NOT NULL,
    "metricName" TEXT NOT NULL,
    "threshold" TEXT NOT NULL,
    "clientId" TEXT NOT NULL,
    "awsAccountId" TEXT NOT NULL,
    "instance" TEXT NOT NULL,
    "state" "aeon"."AlarmState" NOT NULL DEFAULT 'OK',
    "severity" "aeon"."Severity" NOT NULL DEFAULT 'WARNING',
    "status" "aeon"."AlarmStatus" NOT NULL DEFAULT 'Enabled',
    "lastUpdated" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Alarm_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "aeon"."AlarmEvent" (
    "id" TEXT NOT NULL,
    "alarmId" TEXT NOT NULL,
    "fromState" "aeon"."AlarmState" NOT NULL,
    "toState" "aeon"."AlarmState" NOT NULL,
    "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AlarmEvent_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Alarm_alarmName_key" ON "aeon"."Alarm"("alarmName");

-- CreateIndex
CREATE INDEX "Alarm_clientId_awsAccountId_idx" ON "aeon"."Alarm"("clientId", "awsAccountId");

-- AddForeignKey
ALTER TABLE "aeon"."AlarmEvent" ADD CONSTRAINT "AlarmEvent_alarmId_fkey" FOREIGN KEY ("alarmId") REFERENCES "aeon"."Alarm"("id") ON DELETE CASCADE ON UPDATE CASCADE;
