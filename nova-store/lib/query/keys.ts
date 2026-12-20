/**
 * Central query keys. Add keys here only when a feature actually uses
 * TanStack Query.
 */
export const queryKeys = {
    auth: {
        session: () => ["auth", "session"] as const,
    },
};
