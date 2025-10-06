-- CreateTable
CREATE TABLE "public"."CollectionsField" (
    "id" SERIAL NOT NULL,
    "collection" TEXT NOT NULL,
    "field" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "type" TEXT,
    "interface" TEXT,
    "is_required" BOOLEAN DEFAULT false,
    "hidden" BOOLEAN DEFAULT false,
    "readonly" BOOLEAN DEFAULT false,
    "sort" INTEGER,
    "width" TEXT,
    "length" INTEGER,
    "regex" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CollectionsField_pkey" PRIMARY KEY ("id")
);
