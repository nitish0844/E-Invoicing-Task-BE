/*
  Warnings:

  - Added the required column `uploadId` to the `Report` table without a default value. This is not possible if the table is not empty.
  - Made the column `fileName` on table `Report` required. This step will fail if there are existing NULL values in that column.

*/
-- AlterTable
ALTER TABLE "public"."Report" ADD COLUMN     "uploadId" TEXT NOT NULL,
ALTER COLUMN "fileName" SET NOT NULL;
