"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
    ArrowLeft,
    ArrowRight,
    Heart,
    SlidersHorizontal,
} from "lucide-react";

import { Button } from "@/components/ui/button";

type HomeProduct = {
    id: number;
    category: string;
    title: string;
    price: number;
    image: string;
    href: string;
};

const products: HomeProduct[] = [
    {
        id: 1,
        category: "موبایل",
        title: "گوشی موبایل NOVA Pro",
        price: 32900000,
        image: "/images/phone-nova-pro_1788692977.webp",
        href: "/products/nova-pro",
    },
    {
        id: 2,
        category: "لوازم جانبی",
        title: "هدفون بی‌سیم NOVA",
        price: 2490000,
        image: "/images/headphones_1754835753.webp",
        href: "/products/nova-headphones",
    },
    {
        id: 3,
        category: "لپ‌تاپ",
        title: "لپ‌تاپ NovaBook Air",
        price: 48900000,
        image: "/images/NovaBook Air_1755351144.webp",
        href: "/products/novabook-air",
    },
];

const formatPrice = (price: number) =>
    new Intl.NumberFormat("fa-IR").format(price);

type SortOption = "newest" | "price_asc" | "price_desc";

export function ProductSlider() {
    const sliderRef = useRef<HTMLDivElement>(null);
    const [sort, setSort] = useState<SortOption>("newest");
    const [favorites, setFavorites] = useState<number[]>([]);

    const sortedProducts = [...products].sort((a, b) => {
        switch (sort) {
            case "price_asc":
                return a.price - b.price;
            case "price_desc":
                return b.price - a.price;
            default:
                return a.id - b.id;
        }
    });

    const scroll = (direction: "next" | "prev") => {
        const slider = sliderRef.current;
        if (!slider) return;

        const card = slider.querySelector<HTMLElement>("[data-product-card]");
        const distance = card ? card.offsetWidth : 260;

        slider.scrollBy({
            left: direction === "next" ? distance : -distance,
            behavior: "smooth",
        });
    };

    const toggleFavorite = (id: number) => {
        setFavorites((current) =>
            current.includes(id)
                ? current.filter((item) => item !== id)
                : [...current, id],
        );
    };

    return (
        <section aria-labelledby="latest-products-heading" className="w-full">
            {/* Header */}
            <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
                <div>
                    <p className="mb-1 text-xs font-semibold text-primary sm:text-sm">
                        از فروشگاه NOVA
                    </p>
                    <h2
                        id="latest-products-heading"
                        className="text-lg font-black sm:text-2xl"
                    >
                        جدیدترین محصولات
                    </h2>
                </div>

                <Link
                    href="/products"
                    className="inline-flex items-center gap-1 text-xs font-bold text-primary hover:underline sm:text-sm"
                >
                    مشاهده همه
                    <ArrowLeft className="size-4" />
                </Link>
            </div>

            {/* Slider */}
            <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
                {/* Toolbar */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-3 py-3 sm:px-5">
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <SlidersHorizontal className="size-4" />
                        <span>مرتب‌سازی:</span>
                    </div>

                    <div className="flex flex-wrap gap-2">
                        {(
                            [
                                ["newest", "جدیدترین"],
                                ["price_asc", "ارزان‌ترین"],
                                ["price_desc", "گران‌ترین"],
                            ] as const
                        ).map(([value, label]) => (
                            <button
                                key={value}
                                type="button"
                                onClick={() => {
                                    setSort(value);
                                    sliderRef.current?.scrollTo({
                                        left: 0,
                                        behavior: "smooth",
                                    });
                                }}
                                className={`rounded-lg border px-3 py-2 text-[11px] font-semibold transition sm:text-xs ${
                                    sort === value
                                        ? "border-primary bg-primary text-primary-foreground"
                                        : "border-border bg-background text-muted-foreground hover:border-primary hover:text-primary"
                                }`}
                            >
                                {label}
                            </button>
                        ))}
                    </div>
                </div>

                <div className="relative">
                    <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        onClick={() => scroll("prev")}
                        aria-label="محصولات قبلی"
                        className="absolute right-2 top-1/2 z-20 size-9 -translate-y-1/2 rounded-xl bg-background/95 shadow-md"
                    >
                        <ArrowRight className="size-4" />
                    </Button>

                    <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        onClick={() => scroll("next")}
                        aria-label="محصولات بعدی"
                        className="absolute left-2 top-1/2 z-20 size-9 -translate-y-1/2 rounded-xl bg-background/95 shadow-md"
                    >
                        <ArrowLeft className="size-4" />
                    </Button>

                    <div
                        ref={sliderRef}
                        className="flex snap-x snap-mandatory overflow-x-auto scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                    >
                        {sortedProducts.map((product) => {
                            const isFavorite = favorites.includes(product.id);

                            return (
                                <article
                                    key={product.id}
                                    data-product-card
                                    className="group relative flex w-[72%] shrink-0 snap-start flex-col border-l border-border bg-card p-3 transition-colors hover:bg-muted/20 sm:w-1/2 sm:p-4 lg:w-1/4"
                                >
                                    <div className="mb-2 flex items-center justify-between gap-2">
                                        <span className="rounded-full bg-primary px-2 py-0.5 text-[10px] font-black text-primary-foreground">
                                            NOVA
                                        </span>

                                        <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] text-muted-foreground">
                                            {product.category}
                                        </span>
                                    </div>

                                    <Link
                                        href={product.href}
                                        className="relative mb-3 block aspect-square overflow-hidden rounded-xl bg-muted/30"
                                    >
                                        <Image
                                            src={product.image}
                                            alt={product.title}
                                            fill
                                            sizes="(max-width: 640px) 72vw, (max-width: 1024px) 50vw, 25vw"
                                            className="object-contain p-3 transition-transform duration-300 group-hover:scale-105"
                                        />

                                        <button
                                            type="button"
                                            aria-label={
                                                isFavorite
                                                    ? "حذف از علاقه‌مندی‌ها"
                                                    : "افزودن به علاقه‌مندی‌ها"
                                            }
                                            onClick={(event) => {
                                                event.preventDefault();
                                                toggleFavorite(product.id);
                                            }}
                                            className="absolute left-2 top-2 flex size-8 items-center justify-center rounded-full bg-background/90 text-foreground shadow-sm transition hover:text-rose-500"
                                        >
                                            <Heart
                                                className={`size-4 ${
                                                    isFavorite
                                                        ? "fill-rose-500 text-rose-500"
                                                        : ""
                                                }`}
                                            />
                                        </button>
                                    </Link>

                                    <Link
                                        href={product.href}
                                        className="line-clamp-2 min-h-10 text-xs font-semibold leading-6 hover:text-primary sm:text-sm"
                                    >
                                        {product.title}
                                    </Link>

                                    <div className="mt-3 flex items-end justify-between gap-2">
                                        <p className="text-sm font-black text-primary sm:text-base">
                                            {formatPrice(product.price)}
                                            <span className="mr-1 text-[10px] font-medium text-muted-foreground">
                                                تومان
                                            </span>
                                        </p>
                                    </div>

                                    <div className="mt-3 flex items-center justify-between border-t border-border pt-3 text-[10px] text-muted-foreground">
                                        <span>
                                            فروشگاه:{" "}
                                            <b className="text-foreground">
                                                NOVA
                                            </b>
                                        </span>
                                    </div>
                                </article>
                            );
                        })}
                    </div>
                </div>
            </div>
        </section>
    );
}
