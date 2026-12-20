import type { Metadata } from "next";
import { AuthForm } from "@/features/auth/components/auth-form";

export const metadata: Metadata = {
    title: "ورود به حساب کاربری",
    description: "ورود به حساب کاربری فروشگاه NOVA",
};

export default function LoginPage() {
    return <AuthForm mode="login" />;
}