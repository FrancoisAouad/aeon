/*
  Warnings:

  - You are about to drop the column `clientId` on the `Alarm` table. All the data in the column will be lost.
  - Added the required column `client_id` to the `Alarm` table without a default value. This is not possible if the table is not empty.
  - Added the required column `tenant_id` to the `Alarm` table without a default value. This is not possible if the table is not empty.
  - Added the required column `tenant_id` to the `AlarmEvent` table without a default value. This is not possible if the table is not empty.
  - Added the required column `tenant_id` to the `User` table without a default value. This is not possible if the table is not empty.

*/
-- CreateEnum
CREATE TYPE "aeon"."IncidentStatus" AS ENUM ('OPEN', 'ACKNOWLEDGED', 'RESOLVED', 'CLOSED');

-- CreateEnum
CREATE TYPE "aeon"."IncidentType" AS ENUM ('CRITICAL', 'WARNING');

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "aeon"."AlarmState" ADD VALUE 'MAINTENANCE';
ALTER TYPE "aeon"."AlarmState" ADD VALUE 'DISABLED';

-- DropIndex
DROP INDEX "aeon"."Alarm_clientId_awsAccountId_idx";

-- AlterTable
ALTER TABLE "aeon"."Alarm" DROP COLUMN "clientId",
ADD COLUMN     "client_id" TEXT NOT NULL,
ADD COLUMN     "tenant_id" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "aeon"."AlarmEvent" ADD COLUMN     "tenant_id" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "aeon"."User" ADD COLUMN     "tenant_id" TEXT NOT NULL;

-- CreateTable
CREATE TABLE "aeon"."Tenant" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Tenant_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "aeon"."Incident" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "severity" "aeon"."Severity" NOT NULL DEFAULT 'WARNING',
    "status" "aeon"."IncidentStatus" NOT NULL DEFAULT 'OPEN',
    "type" "aeon"."IncidentType" NOT NULL DEFAULT 'WARNING',
    "clientId" TEXT NOT NULL,
    "environmentId" TEXT,
    "alarmId" TEXT,
    "resolvedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Incident_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "aeon"."ServiceAvailability" (
    "id" TEXT NOT NULL,
    "serviceName" TEXT NOT NULL,
    "availability" DOUBLE PRECISION NOT NULL,
    "periodStart" TIMESTAMP(3) NOT NULL,
    "periodEnd" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "clientId" TEXT NOT NULL,

    CONSTRAINT "ServiceAvailability_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "aeon"."Product" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "version" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Product_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "aeon"."Release" (
    "id" TEXT NOT NULL,
    "version" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "date" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "productId" TEXT NOT NULL,

    CONSTRAINT "Release_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "aeon"."Client" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "tenant_id" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Client_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "aeon"."Environment" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "release" TEXT,
    "upgradeDate" TEXT,
    "region" TEXT NOT NULL,
    "clientId" TEXT NOT NULL,
    "productId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Environment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "aeon"."Resource" (
    "id" TEXT NOT NULL,
    "serverName" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "compute" TEXT,
    "storage" TEXT,
    "ipAddress" TEXT,
    "uptime" TEXT,
    "status" TEXT NOT NULL,
    "cost" DOUBLE PRECISION NOT NULL DEFAULT 0.0,
    "taskCount" INTEGER NOT NULL DEFAULT 0,
    "metadata" JSONB,
    "environmentId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Resource_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "aeon"."Inventory" (
    "id" TEXT NOT NULL,
    "sku" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL,
    "category" TEXT NOT NULL,
    "unitPrice" DOUBLE PRECISION NOT NULL,
    "inventoryStatus" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Inventory_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Tenant_name_key" ON "aeon"."Tenant"("name");

-- CreateIndex
CREATE INDEX "Incident_clientId_createdAt_idx" ON "aeon"."Incident"("clientId", "createdAt" DESC);

-- CreateIndex
CREATE INDEX "Incident_clientId_status_idx" ON "aeon"."Incident"("clientId", "status");

-- CreateIndex
CREATE INDEX "Incident_status_createdAt_idx" ON "aeon"."Incident"("status", "createdAt" DESC);

-- CreateIndex
CREATE INDEX "Incident_createdAt_type_idx" ON "aeon"."Incident"("createdAt" DESC, "type");

-- CreateIndex
CREATE INDEX "Incident_severity_status_idx" ON "aeon"."Incident"("severity", "status");

-- CreateIndex
CREATE INDEX "Incident_alarmId_idx" ON "aeon"."Incident"("alarmId");

-- CreateIndex
CREATE INDEX "Incident_environmentId_idx" ON "aeon"."Incident"("environmentId");

-- CreateIndex
CREATE INDEX "ServiceAvailability_clientId_periodStart_idx" ON "aeon"."ServiceAvailability"("clientId", "periodStart" DESC);

-- CreateIndex
CREATE INDEX "ServiceAvailability_clientId_serviceName_idx" ON "aeon"."ServiceAvailability"("clientId", "serviceName");

-- CreateIndex
CREATE INDEX "ServiceAvailability_serviceName_periodStart_idx" ON "aeon"."ServiceAvailability"("serviceName", "periodStart" DESC);

-- CreateIndex
CREATE INDEX "Product_name_idx" ON "aeon"."Product"("name");

-- CreateIndex
CREATE INDEX "Product_status_idx" ON "aeon"."Product"("status");

-- CreateIndex
CREATE INDEX "Product_createdAt_idx" ON "aeon"."Product"("createdAt" DESC);

-- CreateIndex
CREATE INDEX "Release_productId_status_idx" ON "aeon"."Release"("productId", "status");

-- CreateIndex
CREATE INDEX "Release_productId_date_idx" ON "aeon"."Release"("productId", "date");

-- CreateIndex
CREATE UNIQUE INDEX "Client_name_key" ON "aeon"."Client"("name");

-- CreateIndex
CREATE INDEX "Client_tenant_id_idx" ON "aeon"."Client"("tenant_id");

-- CreateIndex
CREATE INDEX "Client_createdAt_idx" ON "aeon"."Client"("createdAt" DESC);

-- CreateIndex
CREATE INDEX "Environment_clientId_type_idx" ON "aeon"."Environment"("clientId", "type");

-- CreateIndex
CREATE INDEX "Environment_clientId_region_idx" ON "aeon"."Environment"("clientId", "region");

-- CreateIndex
CREATE INDEX "Environment_productId_idx" ON "aeon"."Environment"("productId");

-- CreateIndex
CREATE INDEX "Environment_createdAt_idx" ON "aeon"."Environment"("createdAt" DESC);

-- CreateIndex
CREATE INDEX "Resource_environmentId_status_idx" ON "aeon"."Resource"("environmentId", "status");

-- CreateIndex
CREATE INDEX "Resource_environmentId_type_idx" ON "aeon"."Resource"("environmentId", "type");

-- CreateIndex
CREATE INDEX "Resource_serverName_idx" ON "aeon"."Resource"("serverName");

-- CreateIndex
CREATE INDEX "Resource_status_idx" ON "aeon"."Resource"("status");

-- CreateIndex
CREATE UNIQUE INDEX "Inventory_sku_key" ON "aeon"."Inventory"("sku");

-- CreateIndex
CREATE INDEX "Inventory_category_idx" ON "aeon"."Inventory"("category");

-- CreateIndex
CREATE INDEX "Inventory_inventoryStatus_idx" ON "aeon"."Inventory"("inventoryStatus");

-- CreateIndex
CREATE INDEX "Inventory_category_inventoryStatus_idx" ON "aeon"."Inventory"("category", "inventoryStatus");

-- CreateIndex
CREATE INDEX "Inventory_name_idx" ON "aeon"."Inventory"("name");

-- CreateIndex
CREATE INDEX "Inventory_createdAt_idx" ON "aeon"."Inventory"("createdAt" DESC);

-- CreateIndex
CREATE INDEX "Alarm_tenant_id_state_idx" ON "aeon"."Alarm"("tenant_id", "state");

-- CreateIndex
CREATE INDEX "Alarm_tenant_id_severity_idx" ON "aeon"."Alarm"("tenant_id", "severity");

-- CreateIndex
CREATE INDEX "Alarm_client_id_awsAccountId_idx" ON "aeon"."Alarm"("client_id", "awsAccountId");

-- CreateIndex
CREATE INDEX "Alarm_client_id_state_idx" ON "aeon"."Alarm"("client_id", "state");

-- CreateIndex
CREATE INDEX "Alarm_client_id_severity_idx" ON "aeon"."Alarm"("client_id", "severity");

-- CreateIndex
CREATE INDEX "Alarm_createdAt_idx" ON "aeon"."Alarm"("createdAt" DESC);

-- CreateIndex
CREATE INDEX "Alarm_state_severity_idx" ON "aeon"."Alarm"("state", "severity");

-- CreateIndex
CREATE INDEX "Alarm_status_state_idx" ON "aeon"."Alarm"("status", "state");

-- CreateIndex
CREATE INDEX "Alarm_instance_idx" ON "aeon"."Alarm"("instance");

-- CreateIndex
CREATE INDEX "AlarmEvent_tenant_id_timestamp_idx" ON "aeon"."AlarmEvent"("tenant_id", "timestamp" DESC);

-- CreateIndex
CREATE INDEX "AlarmEvent_alarmId_timestamp_idx" ON "aeon"."AlarmEvent"("alarmId", "timestamp" DESC);

-- CreateIndex
CREATE INDEX "AlarmEvent_toState_timestamp_idx" ON "aeon"."AlarmEvent"("toState", "timestamp" DESC);

-- CreateIndex
CREATE INDEX "User_tenant_id_idx" ON "aeon"."User"("tenant_id");

-- CreateIndex
CREATE INDEX "User_role_idx" ON "aeon"."User"("role");

-- CreateIndex
CREATE INDEX "User_verified_idx" ON "aeon"."User"("verified");

-- CreateIndex
CREATE INDEX "User_createdAt_idx" ON "aeon"."User"("createdAt" DESC);

-- AddForeignKey
ALTER TABLE "aeon"."User" ADD CONSTRAINT "User_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "aeon"."Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "aeon"."Alarm" ADD CONSTRAINT "Alarm_client_id_fkey" FOREIGN KEY ("client_id") REFERENCES "aeon"."Client"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "aeon"."Incident" ADD CONSTRAINT "Incident_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "aeon"."Client"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "aeon"."Incident" ADD CONSTRAINT "Incident_environmentId_fkey" FOREIGN KEY ("environmentId") REFERENCES "aeon"."Environment"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "aeon"."Incident" ADD CONSTRAINT "Incident_alarmId_fkey" FOREIGN KEY ("alarmId") REFERENCES "aeon"."Alarm"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "aeon"."ServiceAvailability" ADD CONSTRAINT "ServiceAvailability_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "aeon"."Client"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "aeon"."Release" ADD CONSTRAINT "Release_productId_fkey" FOREIGN KEY ("productId") REFERENCES "aeon"."Product"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "aeon"."Client" ADD CONSTRAINT "Client_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "aeon"."Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "aeon"."Environment" ADD CONSTRAINT "Environment_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "aeon"."Client"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "aeon"."Environment" ADD CONSTRAINT "Environment_productId_fkey" FOREIGN KEY ("productId") REFERENCES "aeon"."Product"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "aeon"."Resource" ADD CONSTRAINT "Resource_environmentId_fkey" FOREIGN KEY ("environmentId") REFERENCES "aeon"."Environment"("id") ON DELETE CASCADE ON UPDATE CASCADE;
