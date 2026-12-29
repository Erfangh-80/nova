# Customer account and storefront capability notes

The storefront uses the existing Nova API contracts through same-origin Next.js Route Handlers. This note records the API limits that must not be papered over with sample content or invented endpoints.

## Customer account endpoints used

- Session: `POST /auth/login`, `POST /auth/refresh`, `POST /auth/logout`, `GET /users/me` (called via the `/api/auth/*` BFF routes).
- Profile: `GET /users/me`, `PATCH /users/me`, `POST /users/me/email-verification`, `POST /users/email-verification/verify`.
- Password: `PATCH /users/me/password`.
- Addresses: `GET|POST /users/me/addresses`, `GET|PATCH|DELETE /users/me/addresses/{addressId}`, `PATCH /users/me/addresses/{addressId}/default`.
- Orders: `GET /orders`, `GET /orders/{orderId}`, `POST /orders`, `POST /orders/{orderId}/cancel`.
- Favorites: `GET|POST /favorites`, `DELETE /favorites/{productId}`.
- Cart and catalog: the documented `/cart*`, `/products`, and `/categories` operations.
- Admin: `/admin/dashboard`, `/admin/products`, public category/product reads, and documented admin writes. Admin route protection remains enforced server-side and by the API.

The BFF retains backend bearer and refresh tokens in `HttpOnly` cookies, validates unsafe request origins, and proxies only same-origin browser requests. The frontend does not receive tokens or DB-only user fields.

## Capability gaps

- `GET /users/me` returns only `id`, `email`, and `createdAt`. `PATCH /users/me` accepts the extended profile fields and returns them, but there is no read endpoint for names, phone, address, national code, postal code, or email verification state. The profile editor therefore accepts changes without pretending it can prefill those fields; it refreshes the supported public session/profile response after an update.
- The API can create a `PENDING` order from a cart and a saved address. Its order contract reports `shippingCost` as zero, and there is no payment gateway/result, wallet, coupon, or selectable shipping operation. The UI records the order through `POST /orders` and does not claim payment success or invent discounts/shipping.
- No notification endpoint or unread-count contract exists. The account header does not display a fabricated unread indicator.
- No customer-level aggregate endpoint exists. Dashboard order, cart-item, and favorite counts are derived from the corresponding authenticated lists/details; payment/success/failure summaries are not shown.

## Audit scope and static content

Address coordinates are persisted as nullable latitude/longitude fields in the address API and database. Both must be supplied as a valid pair or both omitted; sending both as null clears a selected point. Legacy addresses are returned with null coordinates. The storefront map uses Leaflet with OpenStreetMap tiles and does not send coordinates to a geocoder or require a map API key.

The storefront's homepage, category navigation, search/list/detail, product cards, cart/order creation, account views, and admin catalog/dashboard are backed by the existing catalog or authenticated API responses. Catalog errors are rendered as errors rather than replaced with successful-looking empty results. Static NOVA branding, navigation labels, illustrations, and general shopping instructions remain presentation copy, not product/order/user records. The catalog seed command is an explicit development tool with database-safety checks; it is not called by API startup or production runtime.
