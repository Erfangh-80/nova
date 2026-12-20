import { loginWithBackend } from "@/lib/api/bff/auth";
import { setAuthCookies } from "@/lib/api/bff/cookies";
import { bffJson, withBffHandler } from "@/lib/api/bff/handler";
import { readJsonObject } from "@/lib/api/bff/request";
import { isProduction } from "@/lib/config/server-env";
import type { ApiSchemas } from "@/lib/api/types";

export const POST = withBffHandler(async (request) => {
    const body = await readJsonObject(request);
    const result = await loginWithBackend(
        body as unknown as ApiSchemas["LoginRequest"],
    );

    const response = bffJson(
        { data: { user: result.user } },
        { status: 200 },
    );

    return setAuthCookies(response, result.tokens, isProduction());
});
