import { CategoryStrip } from "@/features/home/components/category-strip";
import { HeroSection } from "@/features/home/components/hero-section";
import { CatalogBanner } from "@/features/home/components/promo-banner";
import { StoreBenefits } from "@/features/home/components/store-benefits";
import { ProductSlider } from "@/features/products/components/product-slider";
import type { ApiSchemas } from "@/lib/api/types";
import {
    getHomepageProducts,
    getPublicCategories,
    type PublicProductQuery,
} from "@/lib/api/server/catalog";

type Product = ApiSchemas["Product"];
type Category = ApiSchemas["Category"];

const collections: Array<{
    key: "newest" | "affordable" | "more";
    title: string;
    eyebrow: string;
    description: string;
    query: PublicProductQuery;
    href: string;
}> = [
    {
        key: "newest",
        title: "جدیدترین محصولات",
        eyebrow: "تازه در کاتالوگ",
        description: "محصولاتی که اخیراً به فهرست فروشگاه اضافه شده‌اند.",
        query: { page: 1, limit: 12, sort: "newest" },
        href: "/products?sort=newest",
    },
    {
        key: "affordable",
        title: "شروع از قیمت‌های پایین‌تر",
        eyebrow: "مرتب‌شده بر اساس قیمت",
        description: "مرور کاتالوگ از قیمت کمتر به بیشتر.",
        query: { page: 1, limit: 12, sort: "price_asc" },
        href: "/products?sort=price_asc",
    },
    {
        key: "more",
        title: "محصولات بیشتر در کاتالوگ",
        eyebrow: "ادامهٔ فهرست تازه‌ها",
        description: "صفحهٔ بعدی فهرست محصولات، بر اساس جدیدترین‌ها.",
        query: { page: 2, limit: 12, sort: "newest" },
        href: "/products?sort=newest&page=2",
    },
];

function uniqueAfter(products: Product[], usedIds: Set<string>): Product[] {
    const unique: Product[] = [];
    for (const product of products) {
        if (!usedIds.has(product.id)) {
            usedIds.add(product.id);
            unique.push(product);
        }
    }
    if (unique.length > 0) return unique;
    return [...new Map(products.map((product) => [product.id, product])).values()];
}

export default async function HomePage() {
    const categoryResultPromise = getPublicCategories({
        page: 1,
        limit: 100,
        sort: "name_asc",
        parentId: "null",
    }).then(
        (response) => ({ categories: response.data, failed: false }),
        () => ({ categories: [] as Category[], failed: true }),
    );
    const collectionsPromise = Promise.all(collections.map(async (collection) => {
        try {
            const response = await getHomepageProducts(collection.query);
            return { key: collection.key, products: response.data, failed: false };
        } catch {
            return { key: collection.key, products: [] as Product[], failed: true };
        }
    }));
    const [categoryResult, collectionResults] = await Promise.all([
        categoryResultPromise,
        collectionsPromise,
    ]);

    const categories = categoryResult.categories;
    const usedIds = new Set<string>();
    const productsByKey = new Map<string, Product[]>();
    const errorsByKey = new Map<string, boolean>();

    collectionResults.forEach((result) => {
        errorsByKey.set(result.key, result.failed);
        productsByKey.set(result.key, uniqueAfter(result.products, usedIds));
    });

    const newest = productsByKey.get("newest") ?? [];
    const affordable = productsByKey.get("affordable") ?? [];
    const more = productsByKey.get("more") ?? [];
    const productErrors = {
        newest: errorsByKey.get("newest") ?? false,
        affordable: errorsByKey.get("affordable") ?? false,
        more: errorsByKey.get("more") ?? false,
    };

    return (
        <main className="bg-background">
            <div className="mx-auto flex max-w-7xl flex-col gap-9 px-4 py-5 sm:gap-12 sm:px-6 sm:py-8 lg:gap-16 lg:px-8">
                <HeroSection />
                <CategoryStrip categories={categories} hasError={categoryResult.failed} />

                <ProductSlider
                    products={newest}
                    categories={categories}
                    hasError={productErrors.newest}
                    title="جدیدترین محصولات"
                    eyebrow="تازه در کاتالوگ"
                    description="محصولاتی که اخیراً به فهرست فروشگاه اضافه شده‌اند."
                    seeAllHref="/products?sort=newest"
                />

                <CatalogBanner />

                <ProductSlider
                    products={affordable}
                    categories={categories}
                    hasError={productErrors.affordable}
                    title="شروع از قیمت‌های پایین‌تر"
                    eyebrow="مرتب‌شده بر اساس قیمت"
                    description="مرور کاتالوگ از قیمت کمتر به بیشتر."
                    seeAllHref="/products?sort=price_asc"
                />

                {more.length > 0 || productErrors.more ? (
                    <ProductSlider
                        products={more}
                        categories={categories}
                        hasError={productErrors.more}
                        title="محصولات بیشتر در کاتالوگ"
                        eyebrow="ادامهٔ فهرست تازه‌ها"
                        description="صفحهٔ بعدی فهرست محصولات، بر اساس جدیدترین‌ها."
                        seeAllHref="/products?sort=newest&page=2"
                    />
                ) : null}

                <StoreBenefits />
            </div>
        </main>
    );
}
