import { proxyAuthenticated, readBody } from "@/lib/api/bff/proxy";
import { withBffHandler } from "@/lib/api/bff/handler";

export const GET = withBffHandler(async (request) => {
    const path = `/favorites` + (new URL(request.url).search);
    return proxyAuthenticated(request, path, "GET");
});

export const POST = withBffHandler(async (request) => {
    const path = `/favorites`;
    return proxyAuthenticated(request, path, "POST", await readBody(request));
});
