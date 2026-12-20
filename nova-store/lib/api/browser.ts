import { createApiClient, type ApiClient } from "./client";

let browserClient: ApiClient | null = null;

/**
 * Same-origin API client for browser code. It calls BFF Route Handlers under
 * /api and never reads tokens. Authentication uses HttpOnly cookies.
 */
export function getBrowserApiClient(): ApiClient {
    if (!browserClient) {
        browserClient = createApiClient({
            baseUrl: "/api",
            defaultCredentials: "same-origin",
        });
    }

    return browserClient;
}
