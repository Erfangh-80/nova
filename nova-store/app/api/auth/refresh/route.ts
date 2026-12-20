import { refreshWithBackend } from "@/lib/api/bff/auth";
import {
    readAuthTokens,
    setAuthCookies,
} from "@/lib/api/bff/cookies";
import { withBffHandler } from "@/lib/api/bff/handler";
import { isProduction } from "@/lib/config/server-env";

export const POST = withBffHandler(async (request) => {
    const { refreshToken } = readAuthTokens(request);
    const tokens = await refreshWithBackend(refreshToken ?? "");

    const response = new Response(null, { status: 204 });

    return setAuthCookies(response, tokens, isProduction());
});
