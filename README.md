<div align="center">

# Nova

**An e-commerce platform with a Next.js storefront and an independent Express API.**

[![Storefront](https://img.shields.io/badge/Storefront-Next.js%2016-black?logo=next.js)](nova-store/)
[![API](https://img.shields.io/badge/API-Express%205-444?logo=express)](nova-api/)
[![Database](https://img.shields.io/badge/Database-PostgreSQL-4169E1?logo=postgresql)](nova-api/prisma/schema.prisma)
[![OpenAPI](https://img.shields.io/badge/API-OpenAPI%203.1-85EA2D?logo=swagger)](nova-api/docs/openapi/openapi.yaml)

</div>

## Project Introduction

Nova is a Persian-language e-commerce application for browsing a product catalog and managing customer shopping activity. This repository contains two independently run applications: the Next.js storefront (`nova-store`) and the Express REST API (`nova-api`).

## Screenshots

No real application screenshots are currently included. Screenshots are needed for the storefront home page, product listing, product detail, customer account, cart, and admin dashboard. See the [screenshot capture checklist](docs/screenshots/README.md). No mockups or product photos are presented as application screenshots.

## Features

### Customer storefront

- Browse published products and categories; search, filter, sort, and paginate the catalog.
- View product details and image galleries.
- Register, sign in/out, restore the session, and verify an email address.
- Add products to favorites from the catalog and product details; manage the wishlist.
- Use an authenticated cart: add items, update quantities, remove items, or clear the cart.
- Manage profile fields and password; create and manage delivery addresses, including the default address.
- Create an order from the cart using a saved address; view order history and details, and cancel eligible pending orders.

> Order creation is not payment processing. The current API does not provide payment gateway integration, coupon/wallet support, or shipping-rate calculation; order shipping cost is currently returned as zero. Cart and order creation require an authenticated customer.

### Administration

- View available dashboard aggregates for users, products, and categories.
- Create, edit, and delete products and categories.
- Manage product images, including upload, replacement, metadata, ordering, and primary-image selection.
- Advance an order's status by its known ID, subject to backend rules.

The API does not currently provide an admin user list or admin order listing/search screen. The admin orders page offers status changes by order ID, not order discovery.

## Tech Stack

| Area | Technologies |
| --- | --- |
| Storefront | Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4 |
| Client state and forms | TanStack Query, React Hook Form, Zod |
| Backend | Node.js, Express 5, TypeScript, modular API layers |
| Database and ORM | PostgreSQL, Prisma 7 with the PostgreSQL driver adapter |
| Map picker | Leaflet with OpenStreetMap public tiles; no API key required |
| Authentication | JWT access tokens and rotating opaque refresh tokens; the storefront keeps credentials in HttpOnly cookies and proxies authenticated requests server-side |
| Testing and API contract | Vitest; Supertest on API tests; OpenAPI 3.1, generated storefront types, and OpenAPI validation |

## Architecture

`nova-store` and `nova-api` are separate applications with separate package manifests and install/run commands; this repository does not configure a shared workspace. The browser calls same-origin Next.js Route Handlers (the storefront BFF). Those handlers proxy requests to `nova-api`, keeping auth tokens in HttpOnly cookies and forwarding access tokens to protected API routes. Public catalog requests use the API's public endpoints. The API owns business rules and PostgreSQL persistence through Prisma.

## Project Structure

```text
.
├── README.md
├── docs/
│   └── screenshots/       # Screenshot capture checklist (images not yet supplied)
├── nova-store/             # Next.js storefront, BFF routes, and UI tests
│   ├── app/                # Store, auth, account, admin, and API routes
│   ├── features/           # Home, products, cart, auth, account, admin
│   ├── lib/                # API clients/BFF, OpenAPI types, query keys
│   └── tests/              # UI, API-route, and admin tests
└── nova-api/               # Express API, Prisma schema/migrations, and tests
    ├── docs/openapi/       # OpenAPI source document and references
    ├── prisma/             # PostgreSQL schema and migrations
    ├── src/modules/        # Auth, users, catalog, images, cart, orders, admin
    └── tests/              # Unit and integration tests
```

## Getting Started

### Prerequisites

- Node.js and Corepack (for the storefront's pinned pnpm package manager).
- PostgreSQL and a local development database for Nova.
- Git.

Run the API and storefront in separate terminals. Commands below start from the repository root unless noted.

### 1. Configure and run the API

```bash
cd nova-api
npm ci
cp .env.example .env
```

Edit `nova-api/.env` and set at least:

```dotenv
DATABASE_URL="postgresql://<user>:<password>@localhost:5432/<database>?schema=public"
ACCESS_TOKEN_SECRET="replace-with-a-random-secret-of-at-least-32-characters"
APP_BASE_URL="http://localhost:3000"
```

`DATABASE_URL` must point to your PostgreSQL database. Replace placeholders locally; do not commit credentials. The API also uses the `PRODUCT_IMAGE_STORAGE_PATH` setting in `.env.example`. For verification email, configure `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, and `EMAIL_FROM`. Without SMTP in development, the verification URL is printed to the API log; SMTP is required in production.

Generate the Prisma client and apply the checked-in migrations:

```bash
npx prisma generate --config prisma7.config.ts
npx prisma migrate deploy --config prisma7.config.ts
```

Start the API (defaults to port `3001`):

```bash
npm run dev
```

The API health endpoints are `/health` and `/health/db`; the API base URL is `http://localhost:3001`.

### 2. Configure and run the storefront

In a second terminal:

```bash
cd nova-store
corepack pnpm install
cp .env.example .env.local
```

The example sets `NOVA_API_URL=http://localhost:3001` and `NOVA_APP_ORIGIN=http://localhost:3000`; adjust them if your local setup differs. These are server-side settings; do not rename them to `NEXT_PUBLIC_*`. The address picker uses Leaflet and OpenStreetMap tiles and needs no API key or additional environment variable. Tile loading requires browser internet access; keep the visible OpenStreetMap attribution and follow the public tile usage policy. No geocoding/search service is configured.

Start Next.js (defaults to port `3000`):

```bash
corepack pnpm dev
```

Open [http://localhost:3000](http://localhost:3000). Register a customer account to use customer-only features. Admin pages require an account with the admin role; the API does not ship a default admin login.

## API Documentation

- Interactive Swagger UI after starting the API: [http://localhost:3001/api-docs](http://localhost:3001/api-docs)
- OpenAPI JSON after starting the API: [http://localhost:3001/api-docs.json](http://localhost:3001/api-docs.json)
- OpenAPI source in this repository: [`nova-api/docs/openapi/openapi.yaml`](nova-api/docs/openapi/openapi.yaml)

## Testing

Run commands from the relevant application directory.

**Storefront (`nova-store`):**

```bash
corepack pnpm test                   # Vitest suite
corepack pnpm test:watch             # Vitest watch mode
corepack pnpm typecheck              # TypeScript
corepack pnpm lint                   # ESLint
corepack pnpm test:catalog-cache-runtime
corepack pnpm openapi:check          # Compare generated API types to OpenAPI
```

**API (`nova-api`):**

```bash
npm test                             # Vitest suite
npm run typecheck
npm run build
npm run validate:openapi
```

API database-backed integration tests require a configured PostgreSQL test database and generated Prisma client. Use an isolated test database, never a production database.

## License

The API package metadata declares the [ISC license](nova-api/package.json). No repository-level `LICENSE` file is present; the package metadata should not be taken as a license statement for the entire repository.
