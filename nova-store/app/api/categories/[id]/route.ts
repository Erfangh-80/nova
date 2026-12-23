import { proxyAuthenticated, proxyPublic, readBody } from "@/lib/api/bff/proxy";
import { withBffHandler } from "@/lib/api/bff/handler";
type Context = { params: Promise<{ id: string }> };
export const GET = withBffHandler(async (request, context: Context) => proxyPublic(request, `/categories/${encodeURIComponent((await context.params).id)}`, "GET"));
export const PATCH = withBffHandler(async (request, context: Context) => proxyAuthenticated(request, `/categories/${encodeURIComponent((await context.params).id)}`, "PATCH", await readBody(request)));
export const DELETE = withBffHandler(async (request, context: Context) => proxyAuthenticated(request, `/categories/${encodeURIComponent((await context.params).id)}`, "DELETE"));
