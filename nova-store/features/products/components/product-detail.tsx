import Link from "next/link";
import { ChevronLeft } from "lucide-react";

import { ProductImageFallback } from "./product-image-fallback";
import { formatPrice } from "@/features/products/utils/format-price";
import type { ApiSchemas } from "@/lib/api/types";

type Product = ApiSchemas["Product"];

export function ProductDetail({ product }: { product: Product }) {
    return (
        <main className="min-h-screen bg-background">
            <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
                <nav aria-label="مسیر صفحه" className="mb-6 flex flex-wrap items-center gap-2 text-xs text-muted-foreground sm:text-sm">
                    <Link href="/" className="transition hover:text-foreground">خانه</Link>
                    <ChevronLeft className="size-4" />
                    <Link href="/products" className="transition hover:text-foreground">محصولات</Link>
                    <ChevronLeft className="size-4" />
                    <span className="font-medium text-foreground">{product.name}</span>
                </nav>

                <section className="grid items-start gap-8 lg:grid-cols-2 lg:gap-12">
                    <ProductImageFallback className="aspect-square w-full overflow-hidden rounded-2xl border border-border sm:rounded-3xl" />

                    <div className="min-w-0">
                        <span className={`inline-flex rounded-full px-3 py-1.5 text-xs font-semibold ${product.stock > 0 ? "bg-emerald-50 text-emerald-700" : "bg-muted text-muted-foreground"}`}>
                            {product.stock > 0
                                ? `موجودی: ${product.stock.toLocaleString("fa-IR")}`
                                : "در حال حاضر ناموجود"}
                        </span>

                        <h1 className="mt-4 text-2xl font-black leading-relaxed sm:text-3xl">
                            {product.name}
                        </h1>

                        {product.description ? (
                            <p className="mt-5 text-sm leading-8 text-muted-foreground">
                                {product.description}
                            </p>
                        ) : null}

                        <div className="mt-8 rounded-2xl border border-border bg-card p-5">
                            <p className="text-sm text-muted-foreground">قیمت</p>
                            <p className="mt-2 text-2xl font-black text-primary">
                                {formatPrice(product.price)}
                                <span className="mr-1 text-sm font-medium text-muted-foreground">تومان</span>
                            </p>
                            <Link
                                href="/products"
                                className="mt-6 flex h-12 items-center justify-center rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground transition hover:opacity-90"
                            >
                                بازگشت به محصولات
                            </Link>
                        </div>
                    </div>
                </section>
            </div>
        </main>
    );
}
