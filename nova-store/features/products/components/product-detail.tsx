"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import {
    ArrowLeft,
    Check,
    ChevronLeft,
    Heart,
    Minus,
    Plus,
    RotateCcw,
    ShieldCheck,
    ShoppingBag,
    Star,
    Truck,
} from "lucide-react";
import type { Product } from "../types/product";

type ProductDetailProps = {
    product: Product;
};

type ProductTab = "description" | "specifications" | "reviews";

const formatPrice = (price: number) =>
    `${price.toLocaleString("fa-IR")} تومان`;

export function ProductDetail({ product }: ProductDetailProps) {
    const [selectedImage, setSelectedImage] = useState(0);
    const [selectedColor, setSelectedColor] = useState(
        product.colors[0]?.name ?? "",
    );
    const [selectedCapacity, setSelectedCapacity] = useState(
        product.capacities[0] ?? "",
    );
    const [quantity, setQuantity] = useState(1);
    const [isFavorite, setIsFavorite] = useState(false);
    const [activeTab, setActiveTab] = useState<ProductTab>("description");

    const discount =
        product.oldPrice > product.price
            ? Math.round(
                ((product.oldPrice - product.price) / product.oldPrice) * 100,
            )
            : 0;

    const tabs: { id: ProductTab; label: string }[] = [
        { id: "description", label: "توضیحات محصول" },
        { id: "specifications", label: "مشخصات فنی" },
        { id: "reviews", label: `نظرات کاربران (${product.reviewCount})` },
    ];

    return (
        <main className="min-h-screen bg-background">
            <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
                {/* Breadcrumb */}
                <nav
                    aria-label="مسیر صفحه"
                    className="mb-6 flex flex-wrap items-center gap-2 text-xs text-muted-foreground sm:text-sm"
                >
                    <Link href="/" className="transition hover:text-foreground">
                        خانه
                    </Link>
                    <ChevronLeft className="size-4" />
                    <Link href="/products" className="transition hover:text-foreground">
                        محصولات
                    </Link>
                    <ChevronLeft className="size-4" />
                    <span>{product.category}</span>
                    <ChevronLeft className="size-4" />
                    <span className="font-medium text-foreground">{product.name}</span>
                </nav>

                {/* Product overview */}
                <section className="grid items-start gap-8 lg:grid-cols-2 lg:gap-12">
                    {/* Gallery */}
                    <div className="min-w-0">
                        <div className="relative aspect-square overflow-hidden rounded-2xl border border-border bg-muted/20 sm:rounded-3xl">
                            {discount > 0 && (
                                <span className="absolute right-4 top-4 z-10 rounded-lg bg-destructive px-3 py-1.5 text-xs font-semibold text-white">
                                    {discount.toLocaleString("fa-IR")}٪ تخفیف
                                </span>
                            )}

                            <button
                                type="button"
                                aria-label={
                                    isFavorite
                                        ? "حذف از علاقه‌مندی‌ها"
                                        : "افزودن به علاقه‌مندی‌ها"
                                }
                                aria-pressed={isFavorite}
                                onClick={() => setIsFavorite((value) => !value)}
                                className="absolute left-4 top-4 z-10 flex size-10 items-center justify-center rounded-full border border-border bg-background/90 transition hover:text-destructive"
                            >
                                <Heart
                                    className={`size-5 ${isFavorite ? "fill-destructive text-destructive" : ""
                                        }`}
                                />
                            </button>

                            {product.images.length > 0 && (
                                <Image
                                    src={product.images[selectedImage]}
                                    alt={product.name}
                                    fill
                                    priority
                                    sizes="(max-width: 1024px) 100vw, 50vw"
                                    className="object-contain p-8 sm:p-12"
                                />
                            )}
                        </div>

                        {product.images.length > 1 && (
                            <div className="mt-4 flex flex-wrap gap-3">
                                {product.images.map((image, index) => (
                                    <button
                                        key={image}
                                        type="button"
                                        onClick={() => setSelectedImage(index)}
                                        aria-label={`نمایش تصویر ${index + 1}`}
                                        aria-pressed={selectedImage === index}
                                        className={`relative size-20 overflow-hidden rounded-xl border bg-muted/20 transition sm:size-24 ${selectedImage === index
                                            ? "border-primary ring-1 ring-primary"
                                            : "border-border hover:border-muted-foreground"
                                            }`}
                                    >
                                        <Image
                                            src={image}
                                            alt={`${product.name} - تصویر ${index + 1}`}
                                            fill
                                            sizes="96px"
                                            className="object-contain p-2"
                                        />
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Product information */}
                    <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground sm:text-sm">
                            <span>{product.brand}</span>
                            <span>·</span>
                            <span>کد محصول: {product.sku}</span>
                        </div>

                        <h1 className="mt-3 text-2xl font-bold leading-relaxed tracking-tight sm:text-3xl">
                            {product.name}
                        </h1>

                        <div className="mt-4 flex flex-wrap items-center gap-3">
                            <span className="flex items-center gap-1 rounded-lg bg-amber-500/10 px-2.5 py-1.5 text-sm font-semibold text-amber-600">
                                <Star className="size-4 fill-current" />
                                {product.rating.toLocaleString("fa-IR")}
                            </span>

                            <span className="text-sm text-muted-foreground">
                                {product.reviewCount.toLocaleString("fa-IR")} دیدگاه
                            </span>

                            <span
                                className={`flex items-center gap-1 text-sm ${product.inStock
                                    ? "text-emerald-600"
                                    : "text-destructive"
                                    }`}
                            >
                                <Check className="size-4" />
                                {product.inStock ? "موجود در انبار" : "ناموجود"}
                            </span>
                        </div>

                        <div className="my-6 border-t border-border" />

                        {/* Color selector */}
                        {product.colors.length > 0 && (
                            <div>
                                <div className="flex items-center gap-2 text-sm">
                                    <span className="text-muted-foreground">رنگ:</span>
                                    <span className="font-semibold">{selectedColor}</span>
                                </div>

                                <div className="mt-3 flex flex-wrap gap-3">
                                    {product.colors.map((color) => (
                                        <button
                                            key={color.name}
                                            type="button"
                                            onClick={() => setSelectedColor(color.name)}
                                            aria-label={color.name}
                                            aria-pressed={selectedColor === color.name}
                                            className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-sm transition ${selectedColor === color.name
                                                ? "border-primary bg-primary/5"
                                                : "border-border hover:border-muted-foreground"
                                                }`}
                                        >
                                            <span
                                                className="size-5 rounded-full border border-black/10"
                                                style={{ backgroundColor: color.value }}
                                            />
                                            {color.name}
                                            {selectedColor === color.name && (
                                                <Check className="size-4 text-primary" />
                                            )}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* Capacity selector */}
                        {product.capacities.length > 0 && (
                            <div className="mt-6">
                                <p className="text-sm font-medium">ظرفیت حافظه</p>

                                <div className="mt-3 flex flex-wrap gap-3">
                                    {product.capacities.map((capacity) => (
                                        <button
                                            key={capacity}
                                            type="button"
                                            onClick={() => setSelectedCapacity(capacity)}
                                            aria-pressed={selectedCapacity === capacity}
                                            className={`rounded-xl border px-4 py-2.5 text-sm transition ${selectedCapacity === capacity
                                                ? "border-primary bg-primary/5 font-semibold text-primary"
                                                : "border-border hover:border-muted-foreground"
                                                }`}
                                        >
                                            {capacity}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* Highlights */}
                        {product.highlights.length > 0 && (
                            <div className="mt-7">
                                <h2 className="text-sm font-semibold">ویژگی‌های کلیدی</h2>

                                <ul className="mt-3 grid gap-3 sm:grid-cols-2">
                                    {product.highlights.map((highlight) => (
                                        <li
                                            key={highlight}
                                            className="flex items-start gap-2 text-sm leading-6 text-muted-foreground"
                                        >
                                            <Check className="mt-1 size-4 shrink-0 text-emerald-600" />
                                            {highlight}
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        )}

                        {/* Purchase card */}
                        <div className="mt-8 rounded-2xl border border-border bg-card p-4 sm:p-5">
                            <div className="flex flex-wrap items-center justify-between gap-4">
                                <div>
                                    {product.oldPrice > product.price && (
                                        <p className="text-xs text-muted-foreground">
                                            قیمت قبل از تخفیف
                                        </p>
                                    )}

                                    <p className="mt-1 text-sm text-muted-foreground line-through">
                                        {product.oldPrice > product.price
                                            ? formatPrice(product.oldPrice)
                                            : ""}
                                    </p>

                                    <p className="mt-1 text-xl font-bold sm:text-2xl">
                                        {formatPrice(product.price)}
                                    </p>
                                </div>

                                {discount > 0 && (
                                    <span className="rounded-lg bg-emerald-500/10 px-3 py-2 text-xs font-semibold text-emerald-600 sm:text-sm">
                                        {discount.toLocaleString("fa-IR")}٪ تخفیف
                                    </span>
                                )}
                            </div>

                            <div className="mt-5 flex gap-3">
                                <div className="flex h-12 shrink-0 items-center gap-3 rounded-xl border border-border px-3">
                                    <button
                                        type="button"
                                        aria-label="افزایش تعداد"
                                        onClick={() => setQuantity((value) => value + 1)}
                                    >
                                        <Plus className="size-4" />
                                    </button>

                                    <span className="min-w-4 text-center text-sm font-semibold">
                                        {quantity.toLocaleString("fa-IR")}
                                    </span>

                                    <button
                                        type="button"
                                        aria-label="کاهش تعداد"
                                        onClick={() =>
                                            setQuantity((value) => Math.max(1, value - 1))
                                        }
                                        disabled={quantity === 1}
                                        className="disabled:opacity-40"
                                    >
                                        <Minus className="size-4" />
                                    </button>
                                </div>

                                <button
                                    type="button"
                                    disabled={!product.inStock}
                                    className="flex h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-primary px-3 text-sm font-semibold text-primary-foreground transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50 sm:px-4"
                                >
                                    <ShoppingBag className="size-5 shrink-0" />
                                    <span>
                                        {product.inStock
                                            ? "افزودن به سبد خرید"
                                            : "ناموجود"}
                                    </span>
                                </button>
                            </div>

                            <div className="mt-5 grid grid-cols-3 gap-3 border-t border-border pt-4">
                                <Benefit icon={Truck} label="ارسال سریع" />
                                <Benefit icon={ShieldCheck} label="ضمانت اصالت" />
                                <Benefit icon={RotateCcw} label="ضمانت بازگشت" />
                            </div>
                        </div>
                    </div>
                </section>

                {/* Product details */}
                <section className="mt-12 rounded-2xl border border-border bg-card p-4 sm:mt-16 sm:p-6">
                    <div className="flex gap-5 overflow-x-auto border-b border-border sm:gap-7">
                        {tabs.map((tab) => (
                            <button
                                key={tab.id}
                                type="button"
                                onClick={() => setActiveTab(tab.id)}
                                className={`-mb-px shrink-0 border-b-2 pb-4 text-sm font-medium transition ${activeTab === tab.id
                                    ? "border-primary text-primary"
                                    : "border-transparent text-muted-foreground hover:text-foreground"
                                    }`}
                            >
                                {tab.label}
                            </button>
                        ))}
                    </div>

                    <div className="py-6">
                        {activeTab === "description" && (
                            <div>
                                <h2 className="text-lg font-bold">
                                    معرفی {product.name}
                                </h2>
                                <p className="mt-4 max-w-4xl text-sm leading-8 text-muted-foreground">
                                    {product.description}
                                </p>
                            </div>
                        )}

                        {activeTab === "specifications" && (
                            <div>
                                <h2 className="text-lg font-bold">مشخصات فنی</h2>

                                <div className="mt-4 divide-y divide-border">
                                    {product.specifications.map((specification) => (
                                        <div
                                            key={specification.label}
                                            className="grid grid-cols-2 gap-4 py-4 text-sm"
                                        >
                                            <span className="text-muted-foreground">
                                                {specification.label}
                                            </span>
                                            <span className="font-medium">
                                                {specification.value}
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {activeTab === "reviews" && (
                            <div className="py-6 text-center">
                                <Star className="mx-auto size-9 text-amber-500" />
                                <h2 className="mt-3 font-semibold">نظرات کاربران</h2>
                                <p className="mt-2 text-sm text-muted-foreground">
                                    {product.reviewCount.toLocaleString("fa-IR")} دیدگاه برای این
                                    محصول ثبت شده است.
                                </p>
                            </div>
                        )}
                    </div>
                </section>

                {/* Related products heading */}
                <section className="mt-12 pb-8 sm:mt-16">
                    <div className="flex items-center justify-between gap-4">
                        <div>
                            <h2 className="text-xl font-bold sm:text-2xl">
                                محصولات مرتبط
                            </h2>
                            <p className="mt-2 text-sm text-muted-foreground">
                                محصولات بیشتر از فروشگاه NOVA
                            </p>
                        </div>

                        <Link
                            href="/products"
                            className="flex shrink-0 items-center gap-1 text-sm font-medium text-primary"
                        >
                            مشاهده همه
                            <ArrowLeft className="size-4" />
                        </Link>
                    </div>
                </section>
            </div>
        </main>
    );
}

function Benefit({
    icon: Icon,
    label,
}: {
    icon: typeof Truck;
    label: string;
}) {
    return (
        <div className="flex flex-col items-center gap-2 text-center">
            <Icon className="size-5 text-primary" />
            <span className="text-[10px] leading-5 text-muted-foreground sm:text-xs">
                {label}
            </span>
        </div>
    );
}