import "server-only";

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

export class BffOriginError extends Error {
    constructor() {
        super("The request origin is not allowed.");
        this.name = "BffOriginError";
    }
}

export function requiresOriginCheck(method: string): boolean {
    return !SAFE_METHODS.has(method.toUpperCase());
}

/**
 * Checks the Origin header against the app origin. An explicit trusted origin
 * (NOVA_APP_ORIGIN) takes priority; otherwise the request URL origin is used.
 *
 * When the browser sends Sec-Fetch-Site, only "same-origin" is accepted for
 * unsafe requests. Missing Sec-Fetch-Site is allowed because older clients do
 * not send it; the Origin check still applies.
 */
export function isTrustedOrigin(
    request: Request,
    trustedOrigin?: string,
): boolean {
    const fetchSite = request.headers.get("sec-fetch-site");

    if (fetchSite && fetchSite !== "same-origin") {
        return false;
    }

    const originHeader = request.headers.get("origin");

    if (!originHeader || originHeader === "null") {
        return false;
    }

    let actualOrigin: string;
    let expectedOrigin: string;

    try {
        actualOrigin = new URL(originHeader).origin;
        expectedOrigin = trustedOrigin
            ? new URL(trustedOrigin).origin
            : new URL(request.url).origin;
    } catch {
        return false;
    }

    return actualOrigin === expectedOrigin;
}
