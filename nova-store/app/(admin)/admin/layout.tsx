import { Suspense, type ReactNode } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { ACCESS_TOKEN_COOKIE_NAME } from "@/lib/api/bff/cookies";
import { getNovaApiClient } from "@/lib/api/server/client";
import { ApiError } from "@/lib/api/errors";
import { AdminShell } from "@/features/admin/components/admin-shell";
import { AdminDataProvider } from "@/features/admin/components/admin-data-provider";
import type { ApiSchemas } from "@/lib/api/types";

/** Role check is performed by backend admin middleware against its current database user. */
async function VerifiedAdmin({ children }: Readonly<{ children: ReactNode }>) {
    const token = (await cookies()).get(ACCESS_TOKEN_COOKIE_NAME)?.value;
    if (!token) redirect("/login?returnTo=%2Fadmin");
    let dashboard: ApiSchemas["DashboardStats"];
    try {
        const response = await getNovaApiClient().get<ApiSchemas["DashboardResponse"]>("/admin/dashboard", { headers: { Authorization: `Bearer ${token}` }, credentials: "omit" });
        dashboard = response.data.data;
    } catch (error) {
        if (error instanceof ApiError && error.status === 403) redirect("/");
        if (error instanceof ApiError && error.status === 401) redirect("/login?returnTo=%2Fadmin");
        throw error;
    }
    return <AdminDataProvider dashboard={dashboard}><AdminShell>{children}</AdminShell></AdminDataProvider>;
}

export default function AdminLayout({ children }: Readonly<{ children: ReactNode }>) {
    return <Suspense fallback={<main className="min-h-screen p-8" role="status">در حال بررسی دسترسی مدیر...</main>}><VerifiedAdmin>{children}</VerifiedAdmin></Suspense>;
}
