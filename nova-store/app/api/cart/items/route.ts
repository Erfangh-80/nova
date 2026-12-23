import { proxyAuthenticated, readBody } from "@/lib/api/bff/proxy";
import { withBffHandler } from "@/lib/api/bff/handler";

export const POST = withBffHandler(async (request) => {
    const path = `/cart/items`;
    return proxyAuthenticated(request, path, "POST", await readBody(request));
});
