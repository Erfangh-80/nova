import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const root = process.cwd();

function read(relativePath: string): string {
    return readFileSync(path.join(root, relativePath), "utf8");
}

describe("server-only and browser-safe module boundaries", () => {
    it.each([
        "lib/config/server-env.ts",
        "lib/api/server/client.ts",
        "lib/api/server/catalog.ts",
        "lib/api/bff/cookies.ts",
        "lib/api/bff/auth.ts",
        "lib/api/bff/auth-errors.ts",
        "lib/api/bff/errors.ts",
        "lib/api/bff/handler.ts",
        "lib/api/bff/origin.ts",
        "lib/api/bff/request.ts",
    ])("%s is marked server-only", (file) => {
        expect(read(file)).toMatch(/import\s+["']server-only["']/);
    });

    it.each([
        "lib/api/client.ts",
        "lib/api/browser.ts",
        "lib/api/errors.ts",
        "lib/api/types.ts",
        "lib/api/index.ts",
        "lib/query/client.ts",
        "lib/query/keys.ts",
        "components/providers/query-provider.tsx",
        "features/auth/hooks/use-auth.ts",
    ])("%s does not import server-only modules", (file) => {
        const content = read(file);

        expect(content).not.toMatch(/from\s+["']server-only["']/);
        expect(content).not.toMatch(/from\s+["']@\/lib\/api\/server\//);
        expect(content).not.toMatch(/from\s+["']@\/lib\/api\/bff\//);
        expect(content).not.toMatch(/from\s+["']@\/lib\/config\/server-env["']/);
        expect(content).not.toContain("NOVA_API_URL");
    });

    it("browser auth code does not read or store tokens", () => {
        const files = [
            "lib/api/browser.ts",
            "features/auth/hooks/use-auth.ts",
            "features/auth/components/auth-form.tsx",
            "features/auth/components/auth-nav-link.tsx",
        ];

        for (const file of files) {
            const content = read(file);

            expect(content).not.toContain("localStorage");
            expect(content).not.toContain("sessionStorage");
            expect(content).not.toContain("nova_access_token");
            expect(content).not.toContain("nova_refresh_token");
            expect(content).not.toContain("accessToken");
            expect(content).not.toContain("refreshToken");
        }
    });
});
