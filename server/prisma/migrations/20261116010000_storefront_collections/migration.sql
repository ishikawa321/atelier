CREATE TABLE "Collection" (
  "slug" TEXT PRIMARY KEY,
  "name" TEXT NOT NULL,
  "eyebrow" TEXT NOT NULL,
  "description" TEXT NOT NULL,
  "image" TEXT NOT NULL,
  "imageAlt" TEXT NOT NULL,
  "position" INTEGER NOT NULL DEFAULT 0,
  "isActive" BOOLEAN NOT NULL DEFAULT true
);
CREATE TABLE "CollectionProduct" (
  "collectionSlug" TEXT NOT NULL REFERENCES "Collection"("slug") ON DELETE CASCADE,
  "productId" TEXT NOT NULL REFERENCES "Product"("id") ON DELETE CASCADE,
  "position" INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY ("collectionSlug", "productId")
);
CREATE TABLE "LookItem" (
  "id" TEXT PRIMARY KEY,
  "productId" TEXT NOT NULL REFERENCES "Product"("id") ON DELETE CASCADE,
  "label" TEXT NOT NULL,
  "x" INTEGER NOT NULL CHECK ("x" BETWEEN 0 AND 100),
  "y" INTEGER NOT NULL CHECK ("y" BETWEEN 0 AND 100),
  "position" INTEGER NOT NULL DEFAULT 0
);
