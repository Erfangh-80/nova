# Development catalog seed

The catalog seed creates ten Persian categories (three roots and seven children), 44 Persian products, and image metadata for selected products. It does not create, update, or delete users, sessions, orders, carts, or other data outside its deterministic catalog records.

## Prerequisites

1. Install the API development dependencies (`npm ci`).
2. Configure the existing `DATABASE_URL` in the local ignored `.env` file for a **local PostgreSQL development database**. Do not use production credentials or a production database.
3. Generate the Prisma client if it is not already present:

   ```sh
   npx prisma generate --config prisma7.config.ts
   ```

## Run

From `nova-api`, explicitly label the target environment:

```sh
NOVA_SEED_ENV=development npm run seed:catalog
```

For the repository's integration-test database, load the existing test environment and name it explicitly:

```sh
DOTENV_CONFIG_PATH=.env.test NOVA_SEED_ENV=test npm run seed:catalog
```

`NOVA_SEED_ENV` accepts only `development` or `test`. Seeding is rejected unless the PostgreSQL host is local. Test seeding is restricted to the integration suite's `nova_test_db`; development seeding refuses production-looking and test database names. The script prints only the target environment, host, and database name—not connection credentials.

The script verifies its rows through the existing public API before it reports success: `GET /categories`, `GET /products`, `GET /products/:id/images`, product filtering by `categoryId`, and two pages from the product list.

## Repeatability and images

Category and product IDs are stable UUIDs derived from their seed slugs. The script upserts only those IDs; if a slug is already owned by a different record, the unique constraint makes the run fail instead of overwriting that record. Image metadata uses stable IDs and `seed-catalog/...` storage keys. These are metadata examples only; the API schema has no upload or public image-serving mechanism, so the seed does not create image files or claim those keys are public URLs.

The script never deletes data or resets/migrates the database. Re-running it updates the seeded records and leaves unrelated database records intact. If a record is removed from this seed list later, its previously seeded database row is intentionally not deleted by the script.
