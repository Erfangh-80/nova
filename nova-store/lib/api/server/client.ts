import "server-only";

import { createApiClient, type ApiClient } from "../client";
import { getNovaApiUrl } from "@/lib/config/server-env";

const clients = new Map<string, ApiClient>();

/**
 * Returns a server-side client for Nova API. The base URL comes from the
 * validated server environment and is never sent to browser code.
 */
export function getNovaApiClient(): ApiClient {
    const novaApiUrl = getNovaApiUrl();
    const existing = clients.get(novaApiUrl);

    if (existing) {
        return existing;
    }

    const client = createApiClient({ baseUrl: novaApiUrl });
    clients.set(novaApiUrl, client);

    return client;
}
