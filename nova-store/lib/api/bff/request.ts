import "server-only";

import { ApiError } from "@/lib/api/errors";

export async function readJsonObject(
    request: Request,
): Promise<Record<string, unknown>> {
    let body: unknown;

    try {
        body = await request.json();
    } catch {
        throw new ApiError({
            status: 400,
            code: "BAD_REQUEST",
            message: "The request body must be valid JSON.",
        });
    }

    if (typeof body !== "object" || body === null || Array.isArray(body)) {
        throw new ApiError({
            status: 400,
            code: "BAD_REQUEST",
            message: "The request body must be a JSON object.",
        });
    }

    return body as Record<string, unknown>;
}
