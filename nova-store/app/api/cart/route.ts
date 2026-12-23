import { proxyAuthenticated } from "@/lib/api/bff/proxy";
import { withBffHandler } from "@/lib/api/bff/handler";

export const GET = withBffHandler(async (request) => {
    const path = `/cart` + (new URL(request.url).search);
    return proxyAuthenticated(request, path, "GET");
});

export const DELETE = withBffHandler(async (request) => {
    const path = `/cart`;
    return proxyAuthenticated(request, path, "DELETE");
});
