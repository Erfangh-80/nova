"use client";

import Link from "next/link";
import { UserRound } from "lucide-react";

import { useSession } from "@/features/auth/hooks/use-auth";

export function AuthNavLink({ compact = false }: { compact?: boolean }) {
    const { data: user } = useSession();
    const label = user ? user.email : "ورود / ثبت‌نام";

    return (
        <Link
            href={user ? "/account" : "/login"}
            aria-label={label}
            title={compact ? label : undefined}
            className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-border bg-background text-sm font-medium text-foreground transition-colors hover:border-primary/30 hover:bg-muted focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/30 ${
                compact ? "size-11 px-0 sm:w-auto sm:px-3" : "px-3 sm:px-4"
            }`}
        >
            <UserRound aria-hidden="true" className="size-[18px] shrink-0" />
            <span className={compact ? "hidden max-w-40 truncate sm:inline" : "max-w-40 truncate"}>
                {compact ? (user ? user.email : "ورود") : label}
            </span>
        </Link>
    );
}
