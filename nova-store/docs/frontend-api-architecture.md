# Nova Store — Frontend API Architecture

- Phase: Authentication (final)
- Frontend: `nova-store` (Next.js 16 App Router, React 19, TypeScript)
- Backend: `nova-api` (Express 5, OpenAPI 3.1)
- Status: Login, register, refresh, logout, and current-user Route Handlers are implemented. Login and Register pages, header auth state, and account logout are connected. The custom session store and opaque session ID architecture were removed. Product, category, cart, favorite, profile, address, and order features are not connected yet.

---

## 1. Overall Architecture

The frontend uses native `fetch` as the only HTTP transport. Browser code calls same-origin BFF Route Handlers under `/api`. Route Handlers call Nova API on the server. Authentication tokens live only in server-set HttpOnly cookies.

```mermaid
flowchart LR
    CC[Client Component] --> TQ[TanStack Query]
    TQ --> BC[Browser API client]
    BC -->|same-origin /api/...| RH[Next.js Route Handler]
    RH --> WB[withBffHandler]
    WB --> AUTH[requestWithAuth]
    AUTH --> SC[Server-side API client]
    SC --> API[Nova API]
    RH --> COOKIES[HttpOnly access + refresh cookies]
    COOKIES --> AUTH
```

### Folder layout

```text
app/
  api/auth/
    login/route.ts       POST login
    register/route.ts    POST register (register then login)
    refresh/route.ts     POST refresh and rotate both cookies
    logout/route.ts      POST logout and always clear cookies
    me/route.ts          GET current user with one refresh/retry
lib/
  api/
    generated/
      openapi.d.ts       generated OpenAPI types
    client.ts            browser-safe native fetch client
    browser.ts           same-origin browser API client
    errors.ts            ApiError and backend error normalization
    types.ts             generated type helpers
    index.ts             browser-safe exports
    server/
      client.ts          server-only Nova API client (NOVA_API_URL)
    bff/
      cookies.ts         server-only token cookie helpers
      auth.ts            server-only login/register/refresh/logout and requestWithAuth
      auth-errors.ts     server-only auth error types
      origin.ts          server-only Origin and Sec-Fetch-Site validation
      errors.ts          server-only BFF response and error mapping
      handler.ts         server-only Route Handler wrapper
      request.ts         server-only JSON body reader
  config/
    server-env.ts        server-only environment helpers (NOVA_API_URL, NOVA_APP_ORIGIN)
  query/
    client.ts            QueryClient factory and retry policy
    keys.ts              centralized query keys
features/
  auth/
    hooks/use-auth.ts    useSession, useLogin, useRegister, useLogout
    components/          AuthForm, AuthLayout, PasswordInput, AuthNavLink
  account/
    components/account-sidebar.tsx  uses /api/auth/me and logout
tests/
  api/                   cookie, auth route, BFF, client, error, boundary tests
  ui/                    homepage navigation test
```

### Boundaries

- Browser-safe modules do not import `server-only`, server configuration, or BFF modules.
- Server-only modules start with `import "server-only"`.
- Contract types come from `lib/api/generated/openapi.d.ts`.
- Tokens are never placed in JSON responses, localStorage, sessionStorage, or Client Component props.

---

## 2. Authentication Route Handlers

All routes use `withBffHandler`, which checks Origin and `Sec-Fetch-Site` for unsafe methods, adds `Cache-Control: no-store`, maps errors safely, and clears both auth cookies on `SessionExpiredError`.

| Route | Backend call | Success response | Cookies |
| --- | --- | --- | --- |
| `POST /api/auth/login` | `POST /auth/login` with `{ email, password }` | `200 { data: { user } }` | Set access and refresh cookies |
| `POST /api/auth/register` | `POST /auth/register`, then `POST /auth/login` | `201 { data: user }` | Set access and refresh cookies |
| `POST /api/auth/refresh` | `POST /auth/refresh` with backend refresh cookie | `204` | Rotate both cookies |
| `POST /api/auth/logout` | Best-effort `POST /auth/logout` | `204` | Always clear both cookies |
| `GET /api/auth/me` | `GET /users/me` with Bearer token | `200 { data: user }` | Set new cookies only if refreshed |

- Registration does not create a session in Nova API. The BFF logs in with the same credentials after a successful registration so the new account is usable immediately.
- Refresh failure returns `401 SESSION_EXPIRED` and clears both cookies.
- Logout clears both cookies even when the backend request fails.
- Error responses contain only `{ error: { code, message, fieldErrors?, formErrors? } }`. Upstream 5xx and network failures become `502 UPSTREAM_ERROR` with a safe message.

---

## 3. Cookie and Token Management

`lib/api/bff/cookies.ts` manages two separate cookies:

| Cookie | Value | Max-Age | Attributes |
| --- | --- | --- | --- |
| `nova_access_token` | Nova API access token | 900 seconds (15 minutes) | `HttpOnly`, `SameSite=Lax`, `Path=/`, `Secure` in production |
| `nova_refresh_token` | Nova API refresh token | 604800 seconds (7 days) | `HttpOnly`, `SameSite=Lax`, `Path=/`, `Secure` in production |

- No `Domain` attribute is set.
- Token values are URL-encoded in the cookie and decoded on read.
- Backend `Set-Cookie` headers are never forwarded. Only the refresh token value is extracted and written to the frontend cookie.
- Both cookies are cleared with `Max-Age=0` and an expired `Expires` date.
- The backend refresh token is sent to Nova API with an explicit `Cookie: refreshToken=<value>` header.

---

## 4. Authenticated Server Requests

`requestWithAuth(request, path, options, deps)` in `lib/api/bff/auth.ts`:

1. Reads `nova_access_token` and `nova_refresh_token` from the incoming request cookies.
2. Attaches `Authorization: Bearer <accessToken>` to the backward request.
3. Checks the JWT `exp` claim locally (30-second skew). A malformed token is treated as expired.
4. Refreshes once when the token is expired or malformed, or when Nova API returns `401`.
5. Retries the original request once after a successful refresh.
6. Stops after one refresh and one retry. A second failure throws `SessionExpiredError`.
7. On refresh failure, throws `SessionExpiredError`; `withBffHandler` clears both cookies.
8. Returns new tokens only to the Route Handler, which sets cookies on its response.

`requestWithAuth` is for Route Handlers and Server Actions only. Server Components must not call it and must not mutate cookies or refresh tokens during render. No Server Component currently performs authenticated reads.

---

## 5. UI Integration

- **Login page (`/login`)**: email and password only, matching `LoginRequest`. Shows backend field errors next to the matching field and a form-level error for invalid credentials.
- **Register page (`/register`)**: email and password only, matching `RegisterRequest`. Registration logs in through the BFF and redirects to `/account`.
- **Header**: `AuthNavLink` calls `useSession()` (`GET /api/auth/me`) and shows the login link or the signed-in email link to `/account`.
- **Account sidebar**: shows the authenticated email from `/api/auth/me` and has a working logout button.
- **TanStack Query cache**: login and register clear cached data and set the session user; logout clears the cache and sets the session to `null` after the request finishes.
- No phone login, full name, or dead `/terms`, `/privacy`, and `/forgot-password` links remain in the auth form.

---

## 6. Security

- **CSRF / Origin**: `withBffHandler` requires a matching `Origin` for `POST`, `PUT`, `PATCH`, and `DELETE`. Login, register, refresh, and logout are not exempt.
- **Sec-Fetch-Site**: when present, only `same-origin` is accepted for unsafe methods.
- **Token exposure**: tokens never appear in JSON responses, logs, browser storage, or Client Components. Browser code does not reference cookie names.
- **Error normalization**: `normalizeApiError` handles all backend error envelopes. BFF error responses never include stack traces or raw upstream 5xx messages.
- **Cookie flags**: `HttpOnly` always, `Secure` in production, `SameSite=Lax`, `Path=/`.

---

## 7. Testing and Validation

```bash
pnpm typecheck
pnpm test
pnpm lint
pnpm build
```

Covered tests:

- `tests/api/cookies.test.ts`: two-cookie setup, names, lifetimes, HttpOnly/SameSite/Path/Secure attributes, clearing cookies, refresh token extraction.
- `tests/api/auth.test.ts`: login success/failure, validation errors, Origin rejection, register then login, duplicate registration, refresh rotation, refresh failure clearing, logout when backend is down, `/api/auth/me`, expired token refresh, 401 single retry, refresh loop prevention, and no token exposure in responses.
- `tests/api/bff.test.ts`: Origin and Sec-Fetch-Site validation, auth routes not exempt, safe error mapping, cookie clearing on session expiry.
- `tests/api/boundary.test.ts`: server-only boundaries and browser auth code token safety.
- `tests/api/client.test.ts`, `errors.test.ts`, `env.test.ts`, `query.test.tsx`: existing infrastructure tests.
- `tests/ui/homepage.test.tsx`: homepage sections, removed marketplace content, supported links, responsive structure.

Known pre-existing failures not introduced by this phase:

- `pnpm lint` fails on `components/layout/theme-toggle.tsx` (`react-hooks/set-state-in-effect`) and has 3 existing warnings.
- `pnpm build` fails during prerender of `/account/orders/[id]` because `usePathname()` in `account-sidebar.tsx` and `account-topbar.tsx` is outside `<Suspense>` under `cacheComponents`. Compilation and TypeScript pass.

---

## 8. Environment Variables

| Variable | Required | Scope | Validation |
| --- | --- | --- | --- |
| `NOVA_API_URL` | Yes | Server only | Absolute `http` or `https` URL, no credentials, query, or hash; trailing slash removed |
| `NOVA_APP_ORIGIN` | Optional, recommended in production | Server only | Origin only (`http`/`https`, no credentials, path other than `/`, query, or hash) |

`NOVA_API_URL` and `NOVA_APP_ORIGIN` are never exposed to browser code.

---

## 9. Remaining Limitations

1. **Multi-instance refresh race**: concurrent requests on different server instances can both try to rotate the same refresh token. One succeeds; the other gets `401` and clears that user's cookies. No shared coordinator is used because the custom session store was removed.
2. **No CSRF token**: protection relies on `SameSite=Lax`, Origin validation, and `Sec-Fetch-Site`. Reverse proxies must preserve the request origin or set `NOVA_APP_ORIGIN`.
3. **Inactive users**: backend login does not check `isActive`; `/users/me` does. A disabled user can receive cookies from login and then be rejected by `/api/auth/me`.
4. **No protected-route guard**: account pages do not redirect unauthenticated users yet.
5. **Pre-existing build/lint failures**: account route prerender and theme toggle lint issue were not changed because they are unrelated to authentication.
