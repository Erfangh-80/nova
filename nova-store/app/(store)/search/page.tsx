import type { Metadata } from "next";

import { SearchView } from "@/features/search/components/search-view";
import { products } from "@/features/products/data/products";

export const metadata: Metadata = {
    title: "جستجوی محصولات | NOVA",
    description: "محصولات موردنظرت را در فروشگاه NOVA پیدا کن.",
};

export default function SearchPage() {
    return <SearchView products={products.slice(0, 4)} />;
}