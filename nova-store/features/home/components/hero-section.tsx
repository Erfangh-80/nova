import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, ArrowUpLeft, Layers3, Search } from "lucide-react";

export function HeroSection() {
    return (
        <section
            aria-labelledby="home-hero-title"
            className="grid overflow-hidden rounded-[2rem] border border-border bg-card lg:min-h-[390px] lg:grid-cols-2"
        >
            <div className="relative isolate flex min-h-[300px] flex-col justify-center overflow-hidden bg-primary/5 px-6 py-9 sm:px-10 sm:py-12 lg:px-14">
                <span aria-hidden="true" className="absolute -right-24 -top-28 size-72 rounded-full border border-primary/10" />
                <span aria-hidden="true" className="absolute -right-12 -top-16 size-48 rounded-full border border-primary/10" />
                <div className="relative max-w-xl">
                    <p className="inline-flex items-center gap-2 text-xs font-bold text-primary sm:text-sm">
                        <span className="size-2 rounded-full bg-primary" />
                        فروشگاه آنلاین NOVA
                    </p>
                    <h1 id="home-hero-title" className="mt-4 text-3xl font-black leading-[1.55] tracking-tight sm:text-4xl lg:text-[2.75rem]">
                        انتخاب محصولات،<br className="hidden sm:block" /> ساده و روشن
                    </h1>
                    <p className="mt-3 max-w-lg text-sm leading-7 text-muted-foreground sm:text-base">
                        دسته‌بندی‌ها را مرور کنید، محصولات را با هم مقایسه کنید و جزئیات هر انتخاب را ببینید.
                    </p>
                    <div className="mt-7 flex flex-wrap gap-3">
                        <Link
                            href="/products"
                            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-bold text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/40"
                        >
                            مشاهدهٔ محصولات
                            <ArrowLeft aria-hidden="true" className="size-4" />
                        </Link>
                        <Link
                            href="#store-categories"
                            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-border bg-background px-5 text-sm font-semibold transition-colors hover:border-primary/40 hover:text-primary focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/30"
                        >
                            <Layers3 aria-hidden="true" className="size-4" />
                            مرور دسته‌ها
                        </Link>
                    </div>
                    <Link
                        href="/products"
                        className="mt-6 inline-flex items-center gap-2 text-xs font-semibold text-muted-foreground transition-colors hover:text-primary"
                    >
                        <Search aria-hidden="true" className="size-4" />
                        جست‌وجو در کاتالوگ فروشگاه
                        <ArrowUpLeft aria-hidden="true" className="size-4" />
                    </Link>
                </div>
            </div>

            <div className="relative min-h-[230px] overflow-hidden bg-slate-950 sm:min-h-[320px] lg:min-h-full">
                <Image
                    src="/images/Cinematic-Smartphone.png"
                    alt=""
                    fill
                    preload
                    fetchPriority="high"
                    sizes="(max-width: 1023px) 100vw, 50vw"
                    className="object-cover object-center"
                />
                <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-slate-950/55 via-transparent to-transparent" />
                <div className="absolute bottom-5 right-5 rounded-full border border-white/20 bg-slate-950/65 px-4 py-2 text-xs font-medium text-white sm:bottom-7 sm:right-7 sm:text-sm">
                    از دسته‌بندی تا جزئیات محصول
                </div>
            </div>
        </section>
    );
}
