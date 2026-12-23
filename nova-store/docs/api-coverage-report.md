# Nova Store frontend API audit and coverage

Audit basis: `../../nova-api/docs/openapi/openapi.yaml`, all 12 `$ref` path files under `../../nova-api/docs/openapi/paths/`, every referenced schema under `../../nova-api/docs/openapi/schemas/`, and the backend Express routers/controllers/Zod validation/application/repository code under `../../nova-api/src/modules/`. The path-method-operationId inventory totals **49 operations**. Generated frontend types were checked against the entrypoint with `pnpm openapi:check`.

**Status meanings:** *Already integrated* was used by an existing storefront/auth flow before this work. *Newly integrated* means this work adds a same-origin Route Handler/BFF call and a corresponding account/admin/storefront action where it is supported. *Not applicable to frontend* means service/health plumbing with no customer/admin UI purpose. *Blocked by missing backend capability* means the documented metadata API cannot support a usable feature without an image asset upload/delivery contract.

## Operation matrix (49 rows)

| Method | Endpoint | Operation / feature | Integration status | Relevant frontend files |
|---|---|---|---|---|
| GET | `/` | API welcome | Not applicable to frontend | — |
| GET | `/health` | Process health | Not applicable to frontend | — |
| GET | `/health/db` | Database health | Not applicable to frontend | — |
| POST | `/auth/register` | Account registration and login | Already integrated | `app/api/auth/register/route.ts`, `features/auth/hooks/use-auth.ts`, `features/auth/components/auth-form.tsx` |
| POST | `/auth/login` | Account login | Already integrated | `app/api/auth/login/route.ts`, `features/auth/hooks/use-auth.ts`, `features/auth/components/auth-form.tsx` |
| POST | `/auth/refresh` | HttpOnly session refresh | Already integrated | `app/api/auth/refresh/route.ts`, `lib/api/bff/auth.ts`, `lib/api/bff/cookies.ts` |
| POST | `/auth/logout` | Logout and cookie clearing | Already integrated | `app/api/auth/logout/route.ts`, `features/auth/hooks/use-auth.ts` |
| GET | `/users/me` | Authenticated identity/session summary | Already integrated | `app/api/auth/me/route.ts`, `features/auth/hooks/use-auth.ts`, `components/layout/site-header.tsx` |
| PATCH | `/users/me` | Update current-user profile | Newly integrated | `app/api/users/me/route.ts`, `features/account/components/profile/profile-view.tsx` |
| PATCH | `/users/me/password` | Change password | Newly integrated | `app/api/users/me/password/route.ts`, `features/account/components/profile/security-view.tsx` |
| POST | `/users/me/email-verification` | Request verification email | Newly integrated | `app/api/users/me/email-verification/route.ts`, `features/account/components/profile/profile-view.tsx` |
| POST | `/users/email-verification/verify` | Consume verification token | Newly integrated | `app/api/users/email-verification/verify/route.ts`, `app/(auth)/verify-email/page.tsx`, `features/auth/components/verify-email-view.tsx` |
| GET | `/users/me/addresses` | List account addresses | Newly integrated | `app/api/users/me/addresses/route.ts`, `features/account/components/addresses/addresses-view.tsx` |
| POST | `/users/me/addresses` | Create address | Newly integrated | `app/api/users/me/addresses/route.ts`, `features/account/components/addresses/addresses-view.tsx` |
| GET | `/users/me/addresses/{addressId}` | Get owned address | Newly integrated | `app/api/users/me/addresses/[addressId]/route.ts` |
| PATCH | `/users/me/addresses/{addressId}` | Update owned address | Newly integrated | `app/api/users/me/addresses/[addressId]/route.ts`, `features/account/components/addresses/addresses-view.tsx` |
| DELETE | `/users/me/addresses/{addressId}` | Delete owned address | Newly integrated | `app/api/users/me/addresses/[addressId]/route.ts`, `features/account/components/addresses/addresses-view.tsx` |
| PATCH | `/users/me/addresses/{addressId}/default` | Set default address | Newly integrated | `app/api/users/me/addresses/[addressId]/default/route.ts`, `features/account/components/addresses/addresses-view.tsx` |
| GET | `/categories` | Public category list/catalog | Already integrated | `lib/api/server/catalog.ts`, `components/layout/site-header.tsx`, `features/products/components/products-view.tsx` |
| POST | `/categories` | Create category (admin) | Newly integrated | `app/api/categories/route.ts`, `features/admin/components/catalog-manager.tsx` |
| GET | `/categories/slug/{slug}` | Public category lookup | Already integrated | `lib/api/server/catalog.ts`, `app/(store)/products/[slug]/page.tsx` |
| GET | `/categories/{id}` | Public category detail | Already integrated | `lib/api/server/catalog.ts`, `app/(store)/products/[slug]/page.tsx` |
| PATCH | `/categories/{id}` | Update category (admin) | Newly integrated | `app/api/categories/[id]/route.ts`, `features/admin/components/catalog-manager.tsx` |
| DELETE | `/categories/{id}` | Delete category (admin) | Newly integrated | `app/api/categories/[id]/route.ts`, `features/admin/components/catalog-manager.tsx` |
| GET | `/products` | Public published/active product list | Already integrated | `lib/api/server/catalog.ts`, `app/(store)/products/page.tsx`, `app/(store)/page.tsx` |
| POST | `/products` | Create product (admin) | Newly integrated | `app/api/products/route.ts`, `features/admin/components/catalog-manager.tsx` |
| GET | `/products/{id}` | Public product detail | Already integrated | `lib/api/server/catalog.ts`, `app/(store)/products/[slug]/page.tsx` |
| PATCH | `/products/{id}` | Update product (admin) | Newly integrated | `app/api/products/[id]/route.ts`, `features/admin/components/catalog-manager.tsx` |
| DELETE | `/products/{id}` | Delete product (admin) | Newly integrated | `app/api/products/[id]/route.ts`, `features/admin/components/catalog-manager.tsx` |
| GET | `/products/{productId}/images` | Read product image metadata | Blocked by missing backend capability | No frontend integration; backend only returns storage keys, with no public asset URL/delivery contract |
| POST | `/products/{productId}/images` | Add product image metadata | Blocked by missing backend capability | No frontend integration; no file upload/storage-key acquisition contract |
| GET | `/products/{productId}/images/{imageId}` | Read product image metadata | Blocked by missing backend capability | No frontend integration; metadata cannot resolve into a renderable image |
| PATCH | `/products/{productId}/images/{imageId}` | Update image metadata | Blocked by missing backend capability | No frontend integration; asset lifecycle is not supported |
| DELETE | `/products/{productId}/images/{imageId}` | Delete image metadata | Blocked by missing backend capability | No frontend integration; no asset cleanup contract |
| PATCH | `/products/{productId}/images/{imageId}/primary` | Select primary image metadata | Blocked by missing backend capability | No frontend integration; no asset delivery contract |
| GET | `/favorites` | List favorites | Newly integrated | `app/api/favorites/route.ts`, `features/account/components/wishlist/wishlist-view.tsx` |
| POST | `/favorites` | Add favorite | Newly integrated | `app/api/favorites/route.ts`, `features/products/components/product-actions.tsx`, `features/account/components/wishlist/wishlist-view.tsx` |
| DELETE | `/favorites/{productId}` | Remove favorite | Newly integrated | `app/api/favorites/[productId]/route.ts`, `features/account/components/wishlist/wishlist-view.tsx` |
| GET | `/cart` | Read cart | Newly integrated | `app/api/cart/route.ts`, `features/cart/components/cart-view.tsx` |
| DELETE | `/cart` | Clear cart | Newly integrated | `app/api/cart/route.ts`, `features/cart/components/cart-view.tsx` |
| POST | `/cart/items` | Add product to cart | Newly integrated | `app/api/cart/items/route.ts`, `features/products/components/product-actions.tsx`, `features/account/components/wishlist/wishlist-view.tsx` |
| PATCH | `/cart/items/{productId}` | Change cart quantity | Newly integrated | `app/api/cart/items/[productId]/route.ts`, `features/cart/components/cart-view.tsx` |
| DELETE | `/cart/items/{productId}` | Remove cart item | Newly integrated | `app/api/cart/items/[productId]/route.ts`, `features/cart/components/cart-view.tsx` |
| GET | `/orders` | List own orders | Newly integrated | `app/api/orders/route.ts`, `features/account/components/orders/orders-view.tsx` |
| POST | `/orders` | Create order from cart/address | Newly integrated | `app/api/orders/route.ts`, `features/cart/components/cart-view.tsx` |
| GET | `/orders/{orderId}` | Get own order | Newly integrated | `app/api/orders/[orderId]/route.ts`, `features/account/components/orders/order-detail-view.tsx` |
| POST | `/orders/{orderId}/cancel` | Cancel own pending order | Newly integrated | `app/api/orders/[orderId]/cancel/route.ts`, `features/account/components/orders/order-detail-view.tsx` |
| GET | `/admin/dashboard` | Admin dashboard aggregates | Newly integrated | `app/(admin)/admin/layout.tsx`, `app/api/admin/dashboard/route.ts`, `features/admin/components/admin-dashboard.tsx` |
| PATCH | `/admin/orders/{orderId}/status` | Admin order status transition | Newly integrated | `app/api/admin/orders/[orderId]/status/route.ts`, `app/(admin)/admin/orders/page.tsx`, `features/admin/components/order-status-form.tsx` |

## Admin pages and current scope

- `/admin`: shows backend aggregate counts only (users active/inactive, products published/draft/active/inactive, categories total); intentionally no revenue/order metrics.
- `/admin/products`: creates products, lists the public product result, toggles supported `DRAFT`/`PUBLISHED` status, and deletes; no invented fields or image uploads.
- `/admin/categories`: creates, edits name/slug, lists and deletes categories.
- `/admin/orders`: supports the documented forward status mutation only. An operator must know the order UUID; there is no admin order-list/detail endpoint.
- `/admin/users`: clearly reports that user management is unsupported; shows no simulated users or actions.
- All `/admin` pages are guarded in the server layout by requesting `GET /admin/dashboard` with the HttpOnly access cookie. The backend admin middleware checks current database role and active state. Dashboard reads and admin mutations reach backend admin-protected endpoints; product/category list reads intentionally use the public catalog GETs and only show public results. Product/category writes are enforced by backend admin middleware. The browser never receives role claims or token values. Missing/expired sessions redirect to login; a backend 403 redirects away. Unsafe BFF methods retain same-origin validation and responses are `no-store`.

## Verified backend gaps and limits

1. **User administration:** no documented/backend user list, detail, update-role, activate/deactivate, or delete operation. Only dashboard user aggregates exist. The `/admin/users` page is a capability notice, not CRUD.
2. **Admin order operations:** there is a status update endpoint but no admin order list, order detail, filters, or search. The status page accepts a known order UUID and supported next status; it does not fabricate an order queue.
3. **Product listing for admins:** `GET /products` is public and the controller forces `status=PUBLISHED` and `isActive=true`; there is no admin list operation for drafts/inactive records. The current manager therefore cannot show or recover draft/inactive products through the documented API. Propose a role-protected admin product list with status/active filters before expanding this page.
4. **Product images:** documented rows store `storageKey`/alt text/order only. There is no upload, storage-key issuance, public URL, or asset-delivery contract. The existing metadata mutations cannot create a usable, accessible product-image feature alone.
5. **Profile read:** `GET /users/me` exposes only id/email/createdAt; `PATCH` returns the extended profile, but there is no full-profile GET. The profile UI therefore doesn't seed unreturned values and asks for explicit changes.
6. **Payment/shipping:** orders currently take an address ID, shipping cost is zero on create, and there is no payment/shipping provider API. The checkout only creates the documented order; it does not claim payment success or shipping tracking.

No backend changes were made. For expanded coverage, proposed contracts are: role-protected paginated admin product/user/order search/list endpoints; user detail/update-active/role endpoints; product image upload or storage-key registration plus signed/public image URL and deletion lifecycle; and explicit payment/shipping integrations. Those require backend owner approval and implementation.

## Validation snapshot

- `pnpm test`: **17 files, 135 tests passed** (including BFF integration tests).
- `pnpm typecheck`: **passed** on the final implementation.
- `pnpm lint`: **passed** on the final implementation.
- `pnpm openapi:check`: **passed** (generated API types match the OpenAPI entrypoint).
- `pnpm build`: **passed** with a temporary local catalog stub because this sandbox had no configured/running Nova API. A build without `NOVA_API_URL` fails as required by env validation; with the documented localhost URL but no backend it fails during catalog prerender. The stub was stopped and no mock data/config was committed.
- `git diff --check` and a trailing-whitespace scan of modified/untracked source files: **passed**.
