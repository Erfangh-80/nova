import type { components, operations, paths } from "./generated/openapi";

/**
 * Generated API types. Do not recreate backend request/response contracts by
 * hand when they are available here.
 */
export type ApiPaths = paths;
export type ApiSchemas = components["schemas"];
export type ApiComponents = components;
export type ApiOperations = operations;
export type ApiOperationId = keyof operations;
export type ApiPath = keyof paths;
export type ApiPathMethod = "get" | "post" | "put" | "patch" | "delete";

export type ApiOperation<
    P extends ApiPath,
    M extends ApiPathMethod,
> = M extends keyof paths[P] ? NonNullable<paths[P][M]> : never;

export type ApiSuccessResponseBody<
    P extends ApiPath,
    M extends ApiPathMethod,
    S extends number,
> = ApiOperation<P, M> extends { responses: infer Responses }
    ? S extends keyof Responses
        ? Responses[S] extends { content: { "application/json": infer Body } }
            ? Body
            : never
        : never
    : never;
