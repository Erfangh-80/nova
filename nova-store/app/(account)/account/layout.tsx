import type { ReactNode } from "react";
import type { Metadata } from "next";
import { AccountLayout } from "@/features/account/components/account-layout";

export const metadata: Metadata = {
    title: "حساب کاربری | NOVA",
    description: "مدیریت حساب کاربری در NOVA Store",
};

export default function Layout({
    children,
}: Readonly<{ children: ReactNode }>) {
    return <AccountLayout>{children}</AccountLayout>;
}