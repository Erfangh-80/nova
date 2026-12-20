import Link from "next/link";
import { ArrowLeft, Sparkles } from "lucide-react";

export function HeroSection() {
  return (
    <section className="grid grid-cols-1 gap-3 lg:grid-cols-[minmax(0,1fr)_280px]">
      {/* Main Banner */}
      <div className="relative isolate min-h-[250px] overflow-hidden rounded-2xl bg-[#f40842] sm:min-h-[320px] lg:min-h-[350px]">
        <img
          src="/images/hero-promo.png"
          alt="خرید آنلاین از فروشگاه NOVA"
          fetchPriority="high"
          className="absolute inset-0 -z-10 size-full object-cover"
        />

        {/* Text Content */}
        <div className="absolute inset-y-0 right-0 flex w-[48%] items-center justify-start px-3 text-right sm:w-[43%] sm:px-6 lg:px-8">
          <div className="max-w-sm text-white">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-2.5 py-1.5 text-[10px] font-bold backdrop-blur-sm sm:px-3 sm:text-xs">
              <Sparkles className="size-3.5" />
              فروشگاه آنلاین NOVA
            </span>

            <h1 className="mt-3 text-lg font-black leading-relaxed sm:mt-4 sm:text-3xl lg:text-4xl">
              خرید ساده و مطمئن از NOVA
            </h1>

            <p className="mt-2 hidden text-sm leading-7 text-white/90 sm:block">
              جدیدترین محصولات را در فروشگاه NOVA ببین.
            </p>

            <Link
              href="/products?sort=newest"
              className="mt-4 inline-flex h-9 items-center gap-2 rounded-lg bg-white px-3 text-xs font-bold text-[#e92349] transition hover:bg-white/90 sm:mt-5 sm:h-11 sm:rounded-xl sm:px-4 sm:text-sm"
            >
              مشاهده جدیدترین محصولات
              <ArrowLeft className="size-4" />
            </Link>
          </div>
        </div>

        {/* Slider indicators */}
        <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 gap-1.5 sm:bottom-4">
          <span className="size-2 rounded-full bg-white" />
          <span className="size-2 rounded-full bg-white/45" />
          <span className="size-2 rounded-full bg-white/45" />
          <span className="size-2 rounded-full bg-white/45" />
        </div>
      </div>

      {/* Side Banners */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-1">
        <Link
          href="/products"
          className="group relative min-h-[130px] overflow-hidden rounded-2xl bg-violet-950 p-4 text-white sm:min-h-[155px] lg:min-h-0"
        >
          <div className="absolute -left-8 -top-8 size-32 rounded-full bg-violet-500/30 blur-2xl transition group-hover:bg-violet-400/40" />

          <div className="relative flex h-full flex-col justify-between">
            <span className="text-xs font-semibold text-violet-200">
              انتخاب هوشمندانه
            </span>

            <div>
              <h2 className="text-base font-black sm:text-lg">
                همه محصولات
              </h2>

              <p className="mt-1 text-xs text-violet-200">
                کاتالوگ فروشگاه NOVA
              </p>
            </div>

            <span className="mt-3 flex size-8 items-center justify-center rounded-full bg-white/15 transition group-hover:bg-white/25">
              <ArrowLeft className="size-4" />
            </span>
          </div>
        </Link>

        <Link
          href="/products?sort=price_asc"
          className="group relative min-h-[130px] overflow-hidden rounded-2xl bg-amber-100 p-4 text-amber-950 sm:min-h-[155px] lg:min-h-0"
        >
          <div className="absolute -left-8 -top-8 size-32 rounded-full bg-orange-300/50 blur-2xl" />

          <div className="relative flex h-full flex-col justify-between">
            <span className="text-xs font-semibold text-amber-800">
              خرید اقتصادی
            </span>

            <div>
              <h2 className="text-base font-black sm:text-lg">
                ارزان‌ترین محصولات
              </h2>

              <p className="mt-1 text-xs text-amber-800">
                مقایسه آسان قیمت‌ها
              </p>
            </div>

            <span className="mt-3 flex size-8 items-center justify-center rounded-full bg-amber-950/10 transition group-hover:bg-amber-950/20">
              <ArrowLeft className="size-4" />
            </span>
          </div>
        </Link>
      </div>
    </section>
  );
}
