"use client";

import Link from "next/link";
import { UserRound } from "lucide-react";

import { useSession } from "@/features/auth/hooks/use-auth";

export function AuthNavLink() {
    const { data: user } = useSession();

    return (
        <Link
            href={user ? "/account" : "/login"}
            className="hidden h-10 items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-border bg-background px-4 text-sm font-medium text-foreground transition-colors hover:bg-muted sm:inline-flex"
        >
            <UserRound className="size-4 shrink-0" />
            <span className="max-w-40 truncate">
                {user ? user.email : "ورود / ثبت‌نام"}
            </span>
        </Link>
    );
}
