import { logoutWithBackend } from "@/lib/api/bff/auth";
import {
    clearAuthCookies,
    readAuthTokens,
} from "@/lib/api/bff/cookies";
import { withBffHandler } from "@/lib/api/bff/handler";
import { isProduction } from "@/lib/config/server-env";

export const POST = withBffHandler(async (request) => {
    const { refreshToken } = readAuthTokens(request);

    await logoutWithBackend(refreshToken);

    const response = new Response(null, { status: 204 });

    return clearAuthCookies(response, isProduction());
});
