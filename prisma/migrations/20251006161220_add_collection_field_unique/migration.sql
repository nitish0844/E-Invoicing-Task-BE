/*
  Warnings:

  - A unique constraint covering the columns `[collection,field]` on the table `CollectionsField` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateIndex
CREATE UNIQUE INDEX "CollectionsField_collection_field_key" ON "public"."CollectionsField"("collection", "field");
