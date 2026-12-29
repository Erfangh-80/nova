import type { Metadata } from "next";
import { OrderConfirmationView } from "@/features/cart/components/order-confirmation-view";

export const metadata: Metadata = { title: "تأیید سفارش", description: "نتیجهٔ واقعی ثبت سفارش در NOVA" };

type PageProps = { params: Promise<{ orderId: string }> };

export default async function OrderConfirmationPage({ params }: PageProps) {
    const { orderId } = await params;
    return <OrderConfirmationView orderId={orderId} />;
}
