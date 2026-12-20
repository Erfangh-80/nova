import { ProductSlider } from "@/features/home/components/product-slider";
import { HeroSection } from "@/features/home/components/hero-section";
import { CategoryStrip } from "@/features/home/components/category-strip";
import { PromoBanners } from "@/features/home/components/promo-banner";

export default function HomePage() {
  return (
    <main className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-6 sm:gap-8 sm:px-6 lg:px-8">
      <HeroSection />

      <CategoryStrip />

      <PromoBanners />

      <ProductSlider />
    </main>
  );
}
