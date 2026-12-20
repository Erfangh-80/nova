import Link from "next/link";
import { ArrowLeft, ShoppingBag, Sparkles } from "lucide-react";

export function PromoBanners() {
  return (
    <section
      aria-label="پیشنهادهای فروشگاه NOVA"
      className="grid grid-cols-1 gap-4 md:grid-cols-2"
    >
      {/* بنر اول */}
      <Link
        href="/products?sort=newest"
        className="group relative flex min-h-[170px] items-center overflow-hidden rounded-2xl bg-[#d8c7f5] px-5 py-6 text-violet-950 shadow-sm transition hover:shadow-md sm:min-h-[190px] sm:px-7"
      >
        <div className="absolute -left-8 -top-10 size-40 rounded-full bg-white/30 blur-2xl" />

        <div className="relative z-10 max-w-[65%]">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/60 px-2.5 py-1.5 text-[10px] font-bold sm:text-xs">
            <Sparkles className="size-3.5" />
            تازه‌ترین‌ها
          </span>

          <h2 className="mt-3 text-lg font-black leading-relaxed sm:text-2xl">
            جدیدترین‌های NOVA
          </h2>

          <p className="mt-1 text-xs text-violet-950/75 sm:text-sm">
            محصولات تازه فروشگاه
          </p>

          <span className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-violet-950 px-3 py-2 text-xs font-bold text-white transition group-hover:bg-violet-800">
            مشاهده محصولات
            <ArrowLeft className="size-3.5" />
          </span>
        </div>

        <div className="absolute bottom-5 left-5 flex size-24 rotate-[-8deg] items-center justify-center rounded-3xl bg-white/35 sm:left-8 sm:size-32">
          <ShoppingBag
            className="size-14 text-violet-950/80 sm:size-20"
            strokeWidth={1.2}
          />
        </div>
      </Link>

      {/* بنر دوم */}
      <Link
        href="/products"
        className="group relative flex min-h-[170px] items-center overflow-hidden rounded-2xl bg-[#9be8c7] px-5 py-6 text-emerald-950 shadow-sm transition hover:shadow-md sm:min-h-[190px] sm:px-7"
      >
        <div className="absolute -left-8 -bottom-12 size-48 rounded-full bg-white/35 blur-2xl" />

        <div className="relative z-10 max-w-[65%]">
          <span className="inline-flex rounded-full bg-white/60 px-2.5 py-1.5 text-[10px] font-bold sm:text-xs">
            خرید آسان
          </span>

          <h2 className="mt-3 text-lg font-black leading-relaxed sm:text-2xl">
            خرید از فروشگاه NOVA
          </h2>

          <p className="mt-1 text-xs text-emerald-950/75 sm:text-sm">
            محصولات متنوع با قیمت شفاف
          </p>

          <span className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-emerald-950 px-3 py-2 text-xs font-bold text-white transition group-hover:bg-emerald-800">
            مشاهده همه محصولات
            <ArrowLeft className="size-3.5" />
          </span>
        </div>

        <div className="absolute bottom-5 left-5 flex size-24 rotate-[8deg] items-center justify-center rounded-3xl bg-white/35 sm:left-8 sm:size-32">
          <Sparkles
            className="size-12 text-emerald-950/70 sm:size-16"
            strokeWidth={1.2}
          />
        </div>
      </Link>
    </section>
  );
}
