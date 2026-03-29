/*
  Warnings:

  - The primary key for the `Alarm` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - The primary key for the `AlarmEvent` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - The primary key for the `Credential` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - The primary key for the `User` table will be changed. If it partially fails, the table could be left without primary key constraint.

*/
-- DropForeignKey
ALTER TABLE "aeon"."AlarmEvent" DROP CONSTRAINT "AlarmEvent_alarmId_fkey";

-- AlterTable
ALTER TABLE "aeon"."Alarm" DROP CONSTRAINT "Alarm_pkey",
ALTER COLUMN "id" DROP DEFAULT,
ALTER COLUMN "id" SET DATA TYPE TEXT,
ADD CONSTRAINT "Alarm_pkey" PRIMARY KEY ("id");
DROP SEQUENCE "Alarm_id_seq";

-- AlterTable
ALTER TABLE "aeon"."AlarmEvent" DROP CONSTRAINT "AlarmEvent_pkey",
ALTER COLUMN "id" DROP DEFAULT,
ALTER COLUMN "id" SET DATA TYPE TEXT,
ALTER COLUMN "alarmId" SET DATA TYPE TEXT,
ADD CONSTRAINT "AlarmEvent_pkey" PRIMARY KEY ("id");
DROP SEQUENCE "AlarmEvent_id_seq";

-- AlterTable
ALTER TABLE "aeon"."Credential" DROP CONSTRAINT "Credential_pkey",
ALTER COLUMN "id" DROP DEFAULT,
ALTER COLUMN "id" SET DATA TYPE TEXT,
ALTER COLUMN "userId" SET DATA TYPE TEXT,
ADD CONSTRAINT "Credential_pkey" PRIMARY KEY ("id");
DROP SEQUENCE "Credential_id_seq";

-- AlterTable
ALTER TABLE "aeon"."User" DROP CONSTRAINT "User_pkey",
ALTER COLUMN "id" DROP DEFAULT,
ALTER COLUMN "id" SET DATA TYPE TEXT,
ADD CONSTRAINT "User_pkey" PRIMARY KEY ("id");
DROP SEQUENCE "User_id_seq";

-- AddForeignKey
ALTER TABLE "aeon"."AlarmEvent" ADD CONSTRAINT "AlarmEvent_alarmId_fkey" FOREIGN KEY ("alarmId") REFERENCES "aeon"."Alarm"("id") ON DELETE CASCADE ON UPDATE CASCADE;
