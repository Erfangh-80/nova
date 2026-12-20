import "server-only";

function parseUrl(name: string, value: string): URL {
    let url: URL;

    try {
        url = new URL(value);
    } catch {
        throw new Error(`${name} must be a valid absolute URL.`);
    }

    if (url.protocol !== "http:" && url.protocol !== "https:") {
        throw new Error(`${name} must use http or https.`);
    }

    if (url.username || url.password) {
        throw new Error(`${name} must not contain credentials.`);
    }

    return url;
}

/**
 * Returns the normalized base URL of Nova API. Server-only; never expose this
 * value to browser code.
 */
export function getNovaApiUrl(): string {
    const raw = process.env.NOVA_API_URL?.trim();

    if (!raw) {
        throw new Error("NOVA_API_URL is required.");
    }

    const url = parseUrl("NOVA_API_URL", raw);

    if (url.search || url.hash) {
        throw new Error("NOVA_API_URL must not include a query string or hash.");
    }

    const pathname = url.pathname.replace(/\/+$/, "");

    return `${url.origin}${pathname}`;
}

/**
 * Returns the optional canonical app origin used for Origin checks on
 * cookie-authenticated BFF mutations.
 */
export function getAppOrigin(): string | undefined {
    const raw = process.env.NOVA_APP_ORIGIN?.trim();

    if (!raw) {
        return undefined;
    }

    const url = parseUrl("NOVA_APP_ORIGIN", raw);

    if (url.pathname !== "/" || url.search || url.hash) {
        throw new Error(
            "NOVA_APP_ORIGIN must be an origin only, without a path, query string, or hash.",
        );
    }

    return url.origin;
}

export function isProduction(): boolean {
    return process.env.NODE_ENV === "production";
}
