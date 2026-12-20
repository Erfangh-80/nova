import {
    loginWithBackend,
    registerWithBackend,
} from "@/lib/api/bff/auth";
import { setAuthCookies } from "@/lib/api/bff/cookies";
import { bffJson, withBffHandler } from "@/lib/api/bff/handler";
import { readJsonObject } from "@/lib/api/bff/request";
import { isProduction } from "@/lib/config/server-env";
import type { ApiSchemas } from "@/lib/api/types";

export const POST = withBffHandler(async (request) => {
    const body = await readJsonObject(request);

    const user = await registerWithBackend(
        body as unknown as ApiSchemas["RegisterRequest"],
    );

    // Nova API registration does not create a session. Log in with the same
    // credentials so the new account is usable immediately.
    const login = await loginWithBackend({
        email: String(body.email ?? ""),
        password: String(body.password ?? ""),
    });

    const response = bffJson({ data: user }, { status: 201 });

    return setAuthCookies(response, login.tokens, isProduction());
});
