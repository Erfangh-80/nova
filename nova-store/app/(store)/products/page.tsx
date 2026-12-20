import type { Metadata } from "next";
import { ProductsView } from "@/features/products/components/products-view";

export const metadata: Metadata = {
    title: "همه محصولات",
    description: "مشاهده محصولات فروشگاه NOVA",
};

export default function ProductsPage() {
    return <ProductsView />;
}