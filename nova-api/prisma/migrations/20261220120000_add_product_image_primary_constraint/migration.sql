ALTER TABLE "ProductImage"
  ADD COLUMN "mimeType" TEXT NOT NULL DEFAULT 'image/webp',
  ADD COLUMN "width" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN "height" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN "uploadRequestId" TEXT;

-- Normalize any legacy duplicate primary flags before enforcing one primary per product.
WITH ranked AS (
  SELECT "id", ROW_NUMBER() OVER (PARTITION BY "productId" ORDER BY "sortOrder", "createdAt", "id") AS rank
  FROM "ProductImage"
  WHERE "isPrimary" = TRUE
)
UPDATE "ProductImage" AS image
SET "isPrimary" = FALSE
FROM ranked
WHERE image."id" = ranked."id" AND ranked.rank > 1;

CREATE UNIQUE INDEX "ProductImage_one_primary_per_product"
  ON "ProductImage" ("productId")
  WHERE "isPrimary" = TRUE;

CREATE UNIQUE INDEX "ProductImage_productId_uploadRequestId_key" ON "ProductImage" ("productId", "uploadRequestId");
