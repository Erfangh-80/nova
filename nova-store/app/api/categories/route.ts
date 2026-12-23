import { proxyAuthenticated, proxyPublic, readBody } from "@/lib/api/bff/proxy";
import { withBffHandler } from "@/lib/api/bff/handler";
export const GET = withBffHandler(async request => proxyPublic(request, `/categories${new URL(request.url).search}`, "GET"));
export const POST = withBffHandler(async request => proxyAuthenticated(request, "/categories", "POST", await readBody(request)));
