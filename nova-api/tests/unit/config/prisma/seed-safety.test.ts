import { describe, expect, it } from "vitest";

import { assertSafeSeedTarget } from "../../../../src/config/prisma/seed-safety.js";

const developmentUrl = "postgresql://localhost:5432/nova_dev_db";
const testUrl = "postgresql://127.0.0.1:5432/nova_test_db";

describe("assertSafeSeedTarget", () => {
  it("requires an explicit development or test environment", () => {
    expect(() =>
      assertSafeSeedTarget({ DATABASE_URL: developmentUrl }),
    ).toThrow("set NOVA_SEED_ENV explicitly");

    expect(() =>
      assertSafeSeedTarget({
        DATABASE_URL: developmentUrl,
        NOVA_SEED_ENV: "production",
      }),
    ).toThrow("set NOVA_SEED_ENV explicitly");
  });

  it("accepts a clearly labeled local development database", () => {
    expect(
      assertSafeSeedTarget({
        DATABASE_URL: developmentUrl,
        NOVA_SEED_ENV: "development",
      }),
    ).toEqual({
      environment: "development",
      host: "localhost",
      database: "nova_dev_db",
    });
  });

  it("does not confuse product-named development databases with production", () => {
    expect(
      assertSafeSeedTarget({
        DATABASE_URL: "postgresql://localhost:5432/nova_product_development",
        NOVA_SEED_ENV: "development",
      }).database,
    ).toBe("nova_product_development");
  });

  it("allows only the configured local integration-test database for test seeding", () => {
    expect(
      assertSafeSeedTarget({
        DATABASE_URL: testUrl,
        NOVA_SEED_ENV: "test",
      }),
    ).toEqual({
      environment: "test",
      host: "127.0.0.1",
      database: "nova_test_db",
    });

    expect(() =>
      assertSafeSeedTarget({
        DATABASE_URL: developmentUrl,
        NOVA_SEED_ENV: "test",
      }),
    ).toThrow("restricted to nova_test_db");
  });

  it("rejects remote, production-looking, malformed, and non-PostgreSQL targets", () => {
    expect(() =>
      assertSafeSeedTarget({
        DATABASE_URL: "postgresql://db.example.com:5432/nova_dev_db",
        NOVA_SEED_ENV: "development",
      }),
    ).toThrow("only local development/test database hosts");

    expect(() =>
      assertSafeSeedTarget({
        DATABASE_URL: "postgresql://localhost:5432/nova_prod_db",
        NOVA_SEED_ENV: "development",
      }),
    ).toThrow("production-looking database names");

    expect(() =>
      assertSafeSeedTarget({
        DATABASE_URL: "mysql://localhost:3306/nova_dev_db",
        NOVA_SEED_ENV: "development",
      }),
    ).toThrow("must use PostgreSQL");

    expect(() =>
      assertSafeSeedTarget({
        DATABASE_URL: "not-a-url",
        NOVA_SEED_ENV: "development",
      }),
    ).toThrow("not a valid URL");
  });
});
