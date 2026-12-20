import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { products } from "@/features/products/data/products";
import { ProductDetail } from "@/features/products/components/product-detail";

type Props = {
    params: Promise<{ slug: string }>;
};

export function generateStaticParams() {
    return products.map((product) => ({
        slug: product.slug,
    }));
}

export async function generateMetadata({
    params,
}: Props): Promise<Metadata> {
    const { slug } = await params;
    const product = products.find((item) => item.slug === slug);

    if (!product) {
        return { title: "محصول پیدا نشد" };
    }

    return {
        title: product.name,
        description: product.description,
    };
}

export default async function ProductPage({ params }: Props) {
    const { slug } = await params;
    const product = products.find((item) => item.slug === slug);

    if (!product) {
        notFound();
    }

    return <ProductDetail product={product} />;
}