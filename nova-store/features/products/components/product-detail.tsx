import Link from "next/link";
import { ArrowLeft, BadgeCheck, Barcode, PackageCheck } from "lucide-react";

import { ProductSlider } from "@/features/products/components/product-slider";
import { ProductActions } from "@/features/products/components/product-actions";
import { ProductImageGallery } from "./product-image-gallery";
import { formatPrice } from "@/features/products/utils/format-price";
import type { ApiSchemas } from "@/lib/api/types";

type Product = ApiSchemas["Product"];
type Category = ApiSchemas["Category"];

export function ProductDetail({
    product,
    category,
    relatedProducts,
    categoryError = false,
    relatedError = false,
}: {
    product: Product;
    category?: Category;
    relatedProducts: Product[];
    categoryError?: boolean;
    relatedError?: boolean;
}) {
    const inStock = product.stock > 0;

    return (
        <main className="min-h-screen bg-background">
            <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-9 lg:px-8">
                <nav
                    aria-label="مسیر صفحه"
                    className="mb-7 flex flex-wrap items-center gap-2 text-xs text-muted-foreground sm:text-sm"
                >
                    <Link href="/" className="transition hover:text-primary">خانه</Link>
                    <ArrowLeft aria-hidden="true" className="size-4" />
                    <Link href="/products" className="transition hover:text-primary">محصولات</Link>
                    <ArrowLeft aria-hidden="true" className="size-4" />
                    <span className="max-w-[min(55vw,32rem)] truncate font-medium text-foreground">
                        {product.name}
                    </span>
                </nav>

                <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:gap-10">
                    <section aria-label="تصویر محصول" className="overflow-hidden rounded-3xl border border-border bg-gradient-to-br from-primary/5 via-background to-muted p-3 sm:p-5">
                        <ProductImageGallery product={product} />
                    </section>

                    <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                            <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold ${
                                inStock
                                    ? "bg-emerald-50 text-emerald-800 ring-1 ring-inset ring-emerald-700/10 dark:bg-emerald-950/50 dark:text-emerald-300"
                                    : "bg-muted text-muted-foreground ring-1 ring-inset ring-border"
                            }`}>
                                {inStock ? <BadgeCheck aria-hidden="true" className="size-3.5" /> : null}
                                {inStock ? "موجود در فروشگاه" : "در حال حاضر ناموجود"}
                            </span>
                            {category ? (
                                <Link
                                    href={`/products?categoryId=${encodeURIComponent(category.id)}`}
                                    className="inline-flex items-center rounded-full bg-primary/10 px-3 py-1.5 text-xs font-medium text-primary transition hover:bg-primary/15"
                                >
                                    {category.name}
                                </Link>
                            ) : categoryError ? <span role="status" className="text-xs text-rose-600">دسته‌بندی محصول دریافت نشد.</span> : null}
                            <span className="inline-flex items-center gap-1.5 rounded-full bg-muted px-3 py-1.5 text-xs font-medium text-muted-foreground">
                                <Barcode aria-hidden="true" className="size-3.5" />
                                کد محصول
                                <bdi dir="ltr" className="font-mono">{product.slug}</bdi>
                            </span>
                        </div>

                        <h1 className="mt-4 text-2xl font-black leading-relaxed sm:text-3xl lg:text-4xl">
                            {product.name}
                        </h1>

                        <section className="mt-6 rounded-2xl border border-border bg-card p-4 sm:p-5">
                            <h2 className="text-sm font-bold">توضیحات محصول</h2>
                            {product.description ? (
                                <p className="mt-3 whitespace-pre-line text-sm leading-8 text-muted-foreground sm:text-[15px] sm:leading-9">
                                    {product.description}
                                </p>
                            ) : (
                                <p className="mt-3 text-sm leading-7 text-muted-foreground">
                                    توضیحی برای این محصول ثبت نشده است.
                                </p>
                            )}
                        </section>

                        <section aria-label="قیمت و موجودی" className="mt-5 rounded-2xl border border-border bg-card p-4 sm:p-6">
                            <div className="flex flex-wrap items-end justify-between gap-4">
                                <div>
                                    <p className="text-sm text-muted-foreground">قیمت</p>
                                    <p className="mt-1 flex items-baseline gap-1.5 text-2xl font-black text-primary sm:text-3xl">
                                        <span>{formatPrice(product.price)}</span>
                                        <span className="text-xs font-medium text-muted-foreground sm:text-sm">تومان</span>
                                    </p>
                                </div>

                                <div className={`flex min-w-36 items-center gap-3 rounded-xl px-3 py-2.5 ${
                                    inStock ? "bg-emerald-50/80 text-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200" : "bg-muted text-muted-foreground"
                                }`}>
                                    <PackageCheck aria-hidden="true" className="size-5 shrink-0" />
                                    <div>
                                        <p className="text-xs font-semibold">موجودی</p>
                                        <p className="mt-0.5 text-sm font-bold">
                                            {product.stock.toLocaleString("fa-IR")} عدد
                                        </p>
                                    </div>
                                </div>
                            </div>

                            <div className="mt-5 border-t border-border pt-4">
                                <ProductActions product={product} />
                                <Link href="/products" className="mt-3 flex h-10 items-center justify-center gap-2 text-sm text-muted-foreground hover:text-foreground">بازگشت به محصولات <ArrowLeft aria-hidden="true" className="size-4" /></Link>
                            </div>
                        </section>
                    </div>
                </div>

                {relatedError ? <p role="status" className="mt-12 border-t border-border pt-8 text-sm text-slate-500">محصولات مرتبط در حال حاضر قابل دریافت نیستند.</p> : relatedProducts.length > 0 ? (
                    <section className="mt-12 border-t border-border pt-8 sm:mt-16 sm:pt-10" aria-label="محصولات مرتبط">
                        <ProductSlider
                            products={relatedProducts}
                            categories={category ? [category] : []}
                            title="محصولات مرتبط"
                            seeAllHref={`/products?categoryId=${encodeURIComponent(product.categoryId)}`}
                        />
                    </section>
                ) : null}
            </div>
        </main>
    );
}
