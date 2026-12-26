# Public catalog and product-image caching

Public catalog reads are centralized in `lib/api/server/catalog.ts` and remain Server Component data. The module uses Next.js 16 Cache Components (`'use cache'`, `cacheLife`, and `cacheTag`). React Query remains for interactive client queries such as the admin management table, mutations, and other client-owned state; it is not the homepage slider's source of product data.

| Read | Cache revalidation | Cache key inputs |
| --- | ---: | --- |
| Category lists and category detail | 30 minutes | Page, limit, sort, parent filter; category ID for detail |
| Homepage product collections | 5 minutes | Page, limit, supported sort, and any optional filters |
| Product listing | 2 minutes | Search, category ID, sort, page, and limit |
| Product detail | 90 seconds | Product ID |

The serialized arguments to each cached read are part of the Next.js cache identity. Query variants do not share a product-list response accidentally. Homepage collections, listings, and details share the `catalog:products` tag; product detail additionally has `catalog:product:<id>`.

## Successful admin mutations

All storefront/admin mutations go through authenticated BFF Route Handlers. On successful public product creation (published and active), product update, or product deletion, those handlers call `revalidateTag(tag, { expire: 0 })` for affected catalog tags. The zero-expiry profile requests immediate expiration rather than the stale-while-revalidate behavior of the `"max"` profile. The next request that consumes an expired catalog entry blocks for fresh API data. Failed mutations do not invalidate public cache entries. Draft or inactive creation invalidates only the admin TanStack Query list, not the public catalog.

Product DELETE returns the IDs of its associated images in the same API response that confirms deletion. The BFF immediately expires `product-image:<imageId>` for each one, as well as the catalog and product-detail tags. If the response does not contain a valid image ID list (for example, during a mixed-version deployment), the handler expires the fallback `product-images` tag used by every cached media entry.

Individual image byte deletion and replacement expire that image ID's media tag after success. Adding a new image and changing primary selection, order, alt text, or metadata expire product/catalog tags; metadata-only changes do not evict unchanged media bytes. This separates image-content cache invalidation from product metadata invalidation and avoids clearing unrelated image bytes during normal operations.

## Media and browser HTTP cache

The media BFF fetch is independently cached by Next for up to 300 seconds and tagged with both `product-images` and `product-image:<imageId>`. The individual tag targets replacement/deletion; the broad tag is only a compatibility fallback for a product-delete response that lacks image IDs. The API and BFF return `Cache-Control: public, max-age=0, must-revalidate`, so browser HTTP caches must re-request mutable image URLs rather than consider old bytes fresh. Product `<Image>` elements use `unoptimized` so Next's image optimizer does not create another opaque URL-keyed cache that cannot be purged by the source image ID tag.

## Out-of-band updates

Updates made directly against Nova API or the database bypass the storefront's authenticated BFF and therefore do not invoke immediate Next tag invalidation. The configured time-based `cacheLife` periods remain the fallback for such out-of-band changes. No unauthenticated purge endpoint or webhook is exposed.
