import "server-only";

import { getAppOrigin, isProduction } from "@/lib/config/server-env";
import { clearAuthCookies } from "./cookies";
import { SessionExpiredError } from "./auth-errors";
import { bffJson, toBffErrorResponse } from "./errors";
import {
    BffOriginError,
    isTrustedOrigin,
    requiresOriginCheck,
} from "./origin";

export type BffRouteHandler<Context = unknown> = (
    request: Request,
    context: Context,
) => Promise<Response> | Response;

export interface BffHandlerOptions {
    /**
     * Validate Origin and Sec-Fetch-Site for POST/PUT/PATCH/DELETE. Defaults
     * to true. Never disable this for a cookie-authenticated route, including
     * login, register, refresh, and logout.
     */
    requireTrustedOrigin?: boolean;
}

function ensureNoStore(response: Response): Response {
    if (response.headers.has("Cache-Control")) {
        return response;
    }

    try {
        response.headers.set("Cache-Control", "no-store");
        return response;
    } catch {
        const headers = new Headers(response.headers);
        headers.set("Cache-Control", "no-store");

        return new Response(response.body, {
            status: response.status,
            statusText: response.statusText,
            headers,
        });
    }
}

/**
 * Wraps a BFF Route Handler with origin validation, safe error mapping, and a
 * no-store default. When the session expires, both authentication cookies are
 * cleared.
 */
export function withBffHandler<Context = unknown>(
    handler: BffRouteHandler<Context>,
    options: BffHandlerOptions = {},
): BffRouteHandler<Context> {
    return async (request: Request, context: Context): Promise<Response> => {
        try {
            if (
                options.requireTrustedOrigin !== false &&
                requiresOriginCheck(request.method) &&
                !isTrustedOrigin(request, getAppOrigin())
            ) {
                throw new BffOriginError();
            }

            return ensureNoStore(await handler(request, context));
        } catch (error) {
            const response = toBffErrorResponse(error);

            if (error instanceof SessionExpiredError) {
                clearAuthCookies(response, isProduction());
            }

            return response;
        }
    };
}

export { bffJson };
