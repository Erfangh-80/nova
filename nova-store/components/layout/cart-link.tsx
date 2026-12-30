"use client";

import Link from "next/link";
import { ShoppingCart } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { getBrowserApiClient } from "@/lib/api/browser";
import type { ApiSchemas } from "@/lib/api/types";
import { queryKeys } from "@/lib/query/keys";

export function CartLink() {
    const cart = useQuery({
        queryKey: queryKeys.cart(),
        queryFn: async () => (await getBrowserApiClient().get<ApiSchemas["CartResponse"]>("/cart")).data.data,
    });
    const totalQuantity = cart.data?.totalQuantity ?? 0;
    const label = cart.isError
        ? "سبد خرید؛ دریافت تعداد کالاها ناموفق بود"
        : cart.isPending
            ? "سبد خرید"
            : `سبد خرید، ${totalQuantity.toLocaleString("fa-IR")} کالا`;

    return <Link
        href="/cart"
        aria-label={label}
        title="سبد خرید"
        className="relative inline-flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/40"
    >
        <ShoppingCart aria-hidden="true" className="size-[18px]" />
        {totalQuantity > 0 && !cart.isError && <span aria-hidden="true" className="absolute -left-1 -top-1 inline-flex min-h-5 min-w-5 items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-bold leading-none text-destructive-foreground tabular-nums ring-2 ring-background">
            {totalQuantity > 99 ? "۹۹+" : totalQuantity.toLocaleString("fa-IR")}
        </span>}
    </Link>;
}
