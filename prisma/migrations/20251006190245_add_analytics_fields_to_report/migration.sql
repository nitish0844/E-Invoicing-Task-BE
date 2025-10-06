/*
  Warnings:

  - Added the required column `country` to the `Report` table without a default value. This is not possible if the table is not empty.
  - Added the required column `erp` to the `Report` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "public"."Report" ADD COLUMN     "country" TEXT NOT NULL,
ADD COLUMN     "erp" TEXT NOT NULL,
ADD COLUMN     "technicalReadiness" JSONB;
