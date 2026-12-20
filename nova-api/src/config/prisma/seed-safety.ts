export type SeedTargetEnvironment = "development" | "test";

export type SeedEnvironment = Readonly<{
  DATABASE_URL?: string;
  NOVA_SEED_ENV?: string;
}>;

export type SafeSeedTarget = Readonly<{
  environment: SeedTargetEnvironment;
  host: string;
  database: string;
}>;

const LOCAL_DATABASE_HOSTS = new Set([
  "localhost",
  "127.0.0.1",
  "::1",
  "[::1]",
  "postgres",
  "db",
  "host.docker.internal",
]);

/**
 * Fail closed unless a developer explicitly labels the target as development
 * or test and the PostgreSQL host is local. Test seeding is restricted to the
 * exact database used by this repository's integration tests.
 */
export function assertSafeSeedTarget(env: SeedEnvironment): SafeSeedTarget {
  const environment = env.NOVA_SEED_ENV;

  if (environment !== "development" && environment !== "test") {
    throw new Error(
      "Refusing to seed: set NOVA_SEED_ENV explicitly to development or test.",
    );
  }

  const connectionString = env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("Refusing to seed: DATABASE_URL is not configured.");
  }

  let url: URL;
  try {
    url = new URL(connectionString);
  } catch {
    throw new Error("Refusing to seed: DATABASE_URL is not a valid URL.");
  }

  if (url.protocol !== "postgres:" && url.protocol !== "postgresql:") {
    throw new Error("Refusing to seed: DATABASE_URL must use PostgreSQL.");
  }

  const host = url.hostname.toLowerCase();
  if (!LOCAL_DATABASE_HOSTS.has(host)) {
    throw new Error(
      "Refusing to seed: only local development/test database hosts are allowed.",
    );
  }

  const database = decodeURIComponent(url.pathname.replace(/^\//, ""));
  if (!database) {
    throw new Error("Refusing to seed: DATABASE_URL has no database name.");
  }

  const normalizedDatabase = database.toLowerCase();
  const looksLikeProductionDatabase =
    /production/i.test(normalizedDatabase) ||
    /(^|[-_])prod($|[-_0-9])/i.test(normalizedDatabase);
  if (looksLikeProductionDatabase) {
    throw new Error(
      "Refusing to seed: production-looking database names are not allowed.",
    );
  }

  if (environment === "test" && database !== "nova_test_db") {
    throw new Error(
      `Refusing to seed: test seeding is restricted to nova_test_db (received ${database}).`,
    );
  }

  if (environment === "development" && normalizedDatabase.includes("test")) {
    throw new Error(
      "Refusing to seed: a test database must use NOVA_SEED_ENV=test.",
    );
  }

  return { environment, host, database };
}
