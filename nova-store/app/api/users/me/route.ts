import { proxyAuthenticated, readBody } from "@/lib/api/bff/proxy";
import { withBffHandler } from "@/lib/api/bff/handler";

export const GET = withBffHandler(async (request) => {
    const path = `/users/me` + (new URL(request.url).search);
    return proxyAuthenticated(request, path, "GET");
});

export const PATCH = withBffHandler(async (request) => {
    const path = `/users/me`;
    return proxyAuthenticated(request, path, "PATCH", await readBody(request));
});
