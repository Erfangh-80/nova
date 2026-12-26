# Product image storage and API lifecycle

## Storage design

The `ProductImageStorage` port separates physical objects from Prisma metadata. The current adapter writes sanitized WebP files to a configured filesystem root using an unpredictable UUID filename, exclusive temporary writes, and atomic rename. Database records hold only an opaque internal key; API responses expose only `url`, image dimensions, alt text, ordering, and primary status. Public delivery resolves an image UUID through the database and never accepts a filesystem path.

Uploads are decoded by `sharp`, limited by actual dimensions/pixel count, checked against the declared MIME type, and re-encoded as WebP. JPEG, PNG, and WebP are accepted; SVG, GIF, TIFF, malformed streams, MIME mismatches, and oversized inputs are rejected. Re-encoding strips source metadata and avoids serving original/polyglot bytes.

## Local and production configuration

Local development defaults to `./var/product-images` (ignored runtime data). The adapter resolves relative paths from `process.cwd()`. When the API is started with `nova-api/` as its working directory, the exact default location is `<repository>/nova-api/var/product-images` (in this checkout: `/home/user/nova/nova-api/var/product-images`). `nova-api/.env.example` shows this local setting. Set `PRODUCT_IMAGE_STORAGE_PATH` to a writable path for tests or custom local storage.

**Production must set `PRODUCT_IMAGE_STORAGE_PATH` to an explicitly provisioned durable, shared filesystem volume.** Use an absolute mount path and mount the same persistent read/write volume at that path on every API replica that serves images. The file data must survive container/process restarts; a container-local ephemeral disk is not supported. Back up the volume, monitor capacity, and protect it with deployment IAM/OS permissions. If the platform cannot provide shared durable POSIX storage, implement another adapter for the existing `ProductImageStorage` port (for example object storage) before deploying; do not point a production instance at its container layer.

Limits (positive integer environment variables):

- `PRODUCT_IMAGE_MAX_BYTES` (default 8,388,608 bytes per file)
- `PRODUCT_IMAGE_MAX_WIDTH` and `PRODUCT_IMAGE_MAX_HEIGHT` (default 8,000 pixels)
- `PRODUCT_IMAGE_MAX_PIXELS` (default 40,000,000 decoded pixels)
- `PRODUCT_IMAGE_MAX_FILES` (default 10 files in product creation multipart)
- `PRODUCT_IMAGE_ORPHAN_GRACE_HOURS` (default 24 hours for cleanup)

## Contracts

- `POST /products` accepts existing JSON product creation or multipart with `product` as a JSON string, repeated `images` files, optional `altTexts` JSON array, and optional `primaryIndex`. The product and all image rows commit in one Prisma operation. Files are stored before that DB operation; a DB failure triggers compensating file deletion. Failed compensation leaves an unreferenced file eligible for reconciliation after the grace period.
- `POST /products/{productId}/images` adds one multipart file named `file`. Requires admin bearer auth and a UUID `Idempotency-Key` header. A successful first request returns 201; a retry with the same key returns the prior resource with 200.
- `PUT /products/{productId}/images/{imageId}/file` replaces bytes while preserving image ID, order, and primary status. Requires admin auth and an idempotency key.
- `GET /products/{productId}/images` and `GET /products/{productId}/images/{imageId}` return public metadata without internal keys.
- `GET /media/products/{imageId}` delivers sanitized WebP content; file paths are never part of the URL. The API response uses `Cache-Control: public, max-age=0, must-revalidate` so browsers re-request media rather than treating mutable image IDs as immutable content.
- `PATCH /products/{productId}/images/{imageId}/primary` selects the primary image.
- `PATCH /products/{productId}/images/order` accepts the complete ordered `imageIds` list.
- `PATCH /products/{productId}/images/{imageId}` changes alt text or sort index; omission of image fields from `PATCH /products/{id}` never alters images.
- `DELETE /products/{productId}/images/{imageId}` removes the record, then the object. Deleting a primary promotes the first remaining image.

Product creation is admin-only under the existing active-admin middleware. All image mutation routes use authentication and administrator authorization. Product image reads and media delivery are public.

## Non-atomic failure handling and reconciliation

Filesystem operations cannot join a Postgres transaction. Upload/replace writes the new sanitized file first; a failed DB write removes that new file. Replacement commits the new key before deleting the old file. Delete commits metadata first, then attempts physical deletion. Product deletion captures image IDs and storage keys in its database transaction, commits the cascade, then deletes files. The admin DELETE response includes the removed image IDs (never storage keys) so the storefront can invalidate each corresponding media-cache tag. If a cleanup operation fails, the database points only to committed objects and the orphan is not silently reattached.

Run `npm run product-images:cleanup` in dry-run mode to report image rows whose file is missing and old unreferenced objects. Run with `-- --apply` to remove missing-file metadata and eligible orphan files. Schedule this command as a controlled maintenance job against the same persistent volume and database. New, unreferenced files younger than the grace period are deliberately retained to avoid racing in-flight DB writes.

Missing-file reads return 404 `IMAGE_FILE_MISSING` and are reported by reconciliation; a missing physical object is never replaced with arbitrary or client-provided content.
