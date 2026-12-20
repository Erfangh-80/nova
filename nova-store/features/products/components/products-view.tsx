import { products } from "../data/products";
import { ProductCard } from "./product-card";

export function ProductsView() {
    return (
        <main className="min-h-screen bg-background">
            <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
                <nav className="text-sm text-muted-foreground">
                    خانه <span className="mx-2">/</span> محصولات
                </nav>

                <div className="mt-6 flex flex-wrap items-end justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-bold sm:text-3xl">
                            همه محصولات
                        </h1>
                        <p className="mt-2 text-sm text-muted-foreground">
                            محصولات موردنیاز خود را پیدا کنید.
                        </p>
                    </div>

                    <span className="text-sm text-muted-foreground">
                        {products.length.toLocaleString("fa-IR")} محصول
                    </span>
                </div>

                <div className="mt-8 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-3 xl:grid-cols-4">
                    {products.map((product) => (
                        <ProductCard key={product.id} product={product} />
                    ))}
                </div>
            </div>
        </main>
    );
}