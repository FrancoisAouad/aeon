/*
  Warnings:

  - The primary key for the `Alarm` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - The `id` column on the `Alarm` table would be dropped and recreated. This will lead to data loss if there is data in the column.
  - The primary key for the `AlarmEvent` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - The `id` column on the `AlarmEvent` table would be dropped and recreated. This will lead to data loss if there is data in the column.
  - The primary key for the `Credential` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - The `id` column on the `Credential` table would be dropped and recreated. This will lead to data loss if there is data in the column.
  - The primary key for the `User` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - The `id` column on the `User` table would be dropped and recreated. This will lead to data loss if there is data in the column.
  - Changed the type of `alarmId` on the `AlarmEvent` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.
  - Changed the type of `userId` on the `Credential` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.

*/
-- DropForeignKey
ALTER TABLE "aeon"."AlarmEvent" DROP CONSTRAINT "AlarmEvent_alarmId_fkey";

-- AlterTable
ALTER TABLE "aeon"."Alarm" DROP CONSTRAINT "Alarm_pkey",
DROP COLUMN "id",
ADD COLUMN     "id" SERIAL NOT NULL,
ADD CONSTRAINT "Alarm_pkey" PRIMARY KEY ("id");

-- AlterTable
ALTER TABLE "aeon"."AlarmEvent" DROP CONSTRAINT "AlarmEvent_pkey",
DROP COLUMN "id",
ADD COLUMN     "id" SERIAL NOT NULL,
DROP COLUMN "alarmId",
ADD COLUMN     "alarmId" INTEGER NOT NULL,
ADD CONSTRAINT "AlarmEvent_pkey" PRIMARY KEY ("id");

-- AlterTable
ALTER TABLE "aeon"."Credential" DROP CONSTRAINT "Credential_pkey",
DROP COLUMN "id",
ADD COLUMN     "id" SERIAL NOT NULL,
DROP COLUMN "userId",
ADD COLUMN     "userId" INTEGER NOT NULL,
ADD CONSTRAINT "Credential_pkey" PRIMARY KEY ("id");

-- AlterTable
ALTER TABLE "aeon"."User" DROP CONSTRAINT "User_pkey",
DROP COLUMN "id",
ADD COLUMN     "id" SERIAL NOT NULL,
ADD CONSTRAINT "User_pkey" PRIMARY KEY ("id");

-- CreateIndex
CREATE UNIQUE INDEX "Credential_userId_key" ON "aeon"."Credential"("userId");

-- AddForeignKey
ALTER TABLE "aeon"."AlarmEvent" ADD CONSTRAINT "AlarmEvent_alarmId_fkey" FOREIGN KEY ("alarmId") REFERENCES "aeon"."Alarm"("id") ON DELETE CASCADE ON UPDATE CASCADE;
