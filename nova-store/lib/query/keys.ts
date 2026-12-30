/** Central query keys for backend-backed browser state. */
export const queryKeys = {
    auth: {
        session: () => ["auth", "session"] as const,
    },
    account: {
        profile: () => ["account", "profile"] as const,
        addresses: () => ["account", "addresses"] as const,
        orders: () => ["account", "orders"] as const,
        order: (orderId: string) => ["account", "orders", orderId] as const,
    },
    favorites: () => ["favorites"] as const,
    cart: () => ["cart"] as const,
    admin: {
        orders: (filters: { page: number; limit: number; search: string; status: string }) => ["admin", "orders", filters] as const,
        order: (orderId: string) => ["admin", "orders", orderId] as const,
    },
};
