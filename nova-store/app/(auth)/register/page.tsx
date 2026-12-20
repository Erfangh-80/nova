import type { Metadata } from "next";
import { AuthForm } from "@/features/auth/components/auth-form";

export const metadata: Metadata = {
    title: "ثبت‌نام",
    description: "ساخت حساب کاربری در فروشگاه NOVA",
};

export default function RegisterPage() {
    return <AuthForm mode="register" />;
}