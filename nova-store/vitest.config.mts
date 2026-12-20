import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const rootDir = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
    resolve: {
        alias: {
            "@": rootDir,
            // Next.js resolves server-only to an empty module in the server
            // layer. Mirror that for Node-based unit tests.
            "server-only": path.join(
                rootDir,
                "node_modules/server-only/empty.js",
            ),
        },
    },
    test: {
        environment: "node",
        include: ["tests/**/*.test.ts", "tests/**/*.test.tsx"],
        restoreMocks: true,
    },
});
