import { proxyAuthenticated, readBody } from "@/lib/api/bff/proxy";
import { clearAuthCookies } from "@/lib/api/bff/cookies";
import { withBffHandler } from "@/lib/api/bff/handler";
import { isProduction } from "@/lib/config/server-env";

export const PATCH = withBffHandler(async (request) => {
    const response = await proxyAuthenticated(request, "/users/me/password", "PATCH", await readBody(request));
    if (response.ok) clearAuthCookies(response, isProduction());
    return response;
});
