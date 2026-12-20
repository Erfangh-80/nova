import { requestWithAuth } from "@/lib/api/bff/auth";
import { setAuthCookies } from "@/lib/api/bff/cookies";
import { bffJson, withBffHandler } from "@/lib/api/bff/handler";
import { isProduction } from "@/lib/config/server-env";
import type { ApiSchemas } from "@/lib/api/types";

export const GET = withBffHandler(async (request) => {
    const result = await requestWithAuth<{
        data: ApiSchemas["PublicUser"];
    }>(request, "/users/me");

    const response = bffJson(result.data);

    if (result.tokens) {
        setAuthCookies(response, result.tokens, isProduction());
    }

    return response;
});
