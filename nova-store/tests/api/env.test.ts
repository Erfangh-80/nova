import { afterEach, describe, expect, it, vi } from "vitest";

import {
    getAppOrigin,
    getNovaApiUrl,
    isProduction,
} from "@/lib/config/server-env";

const originalApiUrl = process.env.NOVA_API_URL;
const originalAppOrigin = process.env.NOVA_APP_ORIGIN;

function restore(
    name: "NOVA_API_URL" | "NOVA_APP_ORIGIN",
    value: string | undefined,
) {
    if (value === undefined) {
        delete process.env[name];
    } else {
        process.env[name] = value;
    }
}

afterEach(() => {
    restore("NOVA_API_URL", originalApiUrl);
    restore("NOVA_APP_ORIGIN", originalAppOrigin);
    vi.unstubAllEnvs();
});

describe("server environment", () => {
    it("throws a clear error when NOVA_API_URL is missing", () => {
        delete process.env.NOVA_API_URL;

        expect(() => getNovaApiUrl()).toThrow(/NOVA_API_URL is required/);
    });

    it.each([
        "localhost:3001",
        "/relative/api",
        "ftp://api.example.com",
        "http://user:pass@api.example.com",
        "https://api.example.com?debug=1",
        "https://api.example.com#hash",
    ])("rejects invalid NOVA_API_URL value: %s", (value) => {
        process.env.NOVA_API_URL = value;

        expect(() => getNovaApiUrl()).toThrow(/NOVA_API_URL/);
    });

    it("normalizes the API URL and keeps a base path", () => {
        process.env.NOVA_API_URL = "http://localhost:3001/";
        expect(getNovaApiUrl()).toBe("http://localhost:3001");

        process.env.NOVA_API_URL = "https://api.example.com/v1/";
        expect(getNovaApiUrl()).toBe("https://api.example.com/v1");
    });

    it("validates and normalizes optional NOVA_APP_ORIGIN", () => {
        delete process.env.NOVA_APP_ORIGIN;
        expect(getAppOrigin()).toBeUndefined();

        process.env.NOVA_APP_ORIGIN = "https://shop.example.com/";
        expect(getAppOrigin()).toBe("https://shop.example.com");

        process.env.NOVA_APP_ORIGIN = "https://shop.example.com/path";
        expect(() => getAppOrigin()).toThrow(/NOVA_APP_ORIGIN must be an origin only/);

        process.env.NOVA_APP_ORIGIN = "not-a-url";
        expect(() => getAppOrigin()).toThrow(/NOVA_APP_ORIGIN/);
    });

    it("reads production mode from NODE_ENV", () => {
        vi.stubEnv("NODE_ENV", "production");
        expect(isProduction()).toBe(true);

        vi.stubEnv("NODE_ENV", "development");
        expect(isProduction()).toBe(false);
    });
});
