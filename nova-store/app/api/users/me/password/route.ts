import { proxyAuthenticated, readBody } from "@/lib/api/bff/proxy";
import { withBffHandler } from "@/lib/api/bff/handler";

export const PATCH = withBffHandler(async (request) => {
    const path = `/users/me/password`;
    return proxyAuthenticated(request, path, "PATCH", await readBody(request));
});
