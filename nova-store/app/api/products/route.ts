import { proxyAuthenticated, proxyPublic, readBody } from "@/lib/api/bff/proxy";
import { withBffHandler } from "@/lib/api/bff/handler";
export const GET = withBffHandler(async request => proxyPublic(request, `/products${new URL(request.url).search}`, "GET"));
export const POST = withBffHandler(async request => proxyAuthenticated(request, "/products", "POST", await readBody(request)));
