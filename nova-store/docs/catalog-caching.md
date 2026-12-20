# Public catalog caching

Public catalog reads are centralized in `lib/api/server/catalog.ts` and remain Server Component data. The module uses the installed Next.js 16 Cache Components APIs (`'use cache'`, `cacheLife`, and `cacheTag`); React Query remains limited to interactive client data such as sessions and mutations.

| Read | Cache revalidation | Cache key inputs |
| --- | ---: | --- |
| Category lists and category detail | 30 minutes | Page, limit, sort, parent filter; category ID for detail |
| Homepage product collections | 5 minutes | Page, limit, supported sort, and any optional filters |
| Product listing | 2 minutes | Search, category ID, sort, page, and limit |
| Product detail | 90 seconds | Product ID |

The serialized arguments to each cached read are part of the Next.js cache identity. Query variants therefore do not share a product-list response accidentally. Normal page renders share identical cached reads; different collection queries intentionally remain separate.

## Tags and future invalidation

- `catalog:categories` tags category list and detail entries.
- `catalog:products` tags homepage collections, listings, and product details.
- `catalog:category:<id>` and `catalog:product:<id>` provide entity-level tags for details.

No invalidation route or webhook is exposed by this storefront. The current API contract does not provide an admin-to-storefront catalog-change event or a configured webhook secret, so adding an unauthenticated purge endpoint would be unsafe and would imply an integration that does not exist. When the API/admin deployment can authenticate an invalidation request, that integration can call `revalidateTag(tag, 'max')` for the catalog tags and optionally `revalidatePath('/')` or the affected product path. Time-based `cacheLife` revalidation works without that future integration.
