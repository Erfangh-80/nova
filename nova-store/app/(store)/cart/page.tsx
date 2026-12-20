import type { Metadata } from "next";
import { CheckoutFlow } from "@/features/cart/components/checkout-flow";

export const metadata: Metadata = {
    title: "سبد خرید",
    description: "مشاهده سبد خرید و تکمیل مراحل سفارش در NOVA",
};

export default function CartPage() {
    return <CheckoutFlow />;
}