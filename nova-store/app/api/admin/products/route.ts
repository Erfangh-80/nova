import { proxyAuthenticated } from "@/lib/api/bff/proxy";
import { withBffHandler } from "@/lib/api/bff/handler";

export const GET = withBffHandler(async request => {
    const query = new URL(request.url).search;
    return proxyAuthenticated(request, `/admin/products${query}`, "GET");
});
