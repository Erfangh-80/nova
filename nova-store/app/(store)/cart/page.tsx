import type { Metadata } from "next";
import { CartView } from "@/features/cart/components/cart-view";
export const metadata: Metadata = { title: "سبد خرید", description: "مشاهده سبد خرید و ثبت سفارش در NOVA" };
export default function CartPage() { return <CartView />; }
