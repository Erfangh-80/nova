import { defineConfig } from "vitest/config";
import dotenv from "dotenv";

dotenv.config({ path: ".env.test", override: true });
process.env.ACCESS_TOKEN_SECRET ??= "unit-test-secret-which-is-over-32-characters";

export default defineConfig({
    test: {
        include: ["tests/**/*.test.ts"],
    },
});