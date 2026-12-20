import {
    ChevronDown,
    RotateCcw,
    SlidersHorizontal,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";

const categories = [
    "موبایل",
    "لپ‌تاپ",
    "هدفون و هندزفری",
    "ساعت هوشمند",
    "لوازم جانبی",
];

const brands = ["NOVA", "Apple", "Samsung", "Xiaomi", "Sony"];

function FilterSection({
    title,
    children,
}: {
    title: string;
    children: React.ReactNode;
}) {
    return (
        <section className="py-5 first:pt-0 last:pb-0">
            <div className="mb-4 flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold">{title}</h3>
                <ChevronDown className="size-4 text-muted-foreground" />
            </div>

            {children}
        </section>
    );
}

function FilterOption({
    label,
    count,
}: {
    label: string;
    count?: string;
}) {
    return (
        <label className="flex cursor-pointer items-center justify-between gap-3 rounded-lg py-2 text-sm transition-colors hover:text-primary">
            <span className="flex items-center gap-2.5">
                <Checkbox />
                <span>{label}</span>
            </span>

            {count && (
                <span className="text-xs text-muted-foreground">{count}</span>
            )}
        </label>
    );
}

export function SearchFilters() {
    return (
        <aside className="h-fit rounded-2xl border border-border bg-card p-5">
            <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                    <SlidersHorizontal className="size-4 text-primary" />
                    <h2 className="font-semibold">فیلتر محصولات</h2>
                </div>

                <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="gap-1.5 text-xs text-muted-foreground"
                >
                    <RotateCcw className="size-3.5" />
                    پاک کردن
                </Button>
            </div>

            <Separator className="my-5" />

            <FilterSection title="دسته‌بندی">
                <div className="space-y-0.5">
                    {categories.map((category, index) => (
                        <FilterOption
                            key={category}
                            label={category}
                            count={["۲۴", "۱۸", "۳۲", "۱۲", "۴۵"][index]}
                        />
                    ))}
                </div>
            </FilterSection>

            <Separator />

            <FilterSection title="محدوده قیمت">
                <div className="grid grid-cols-2 gap-2">
                    <div className="space-y-1.5">
                        <label className="text-xs text-muted-foreground">از قیمت</label>
                        <Input
                            inputMode="numeric"
                            placeholder="۰"
                            className="h-10 rounded-lg text-sm"
                        />
                    </div>

                    <div className="space-y-1.5">
                        <label className="text-xs text-muted-foreground">تا قیمت</label>
                        <Input
                            inputMode="numeric"
                            placeholder="۱۰۰,۰۰۰,۰۰۰"
                            className="h-10 rounded-lg text-sm"
                        />
                    </div>
                </div>

                <p className="mt-3 text-xs leading-6 text-muted-foreground">
                    قیمت‌ها به تومان نمایش داده می‌شوند.
                </p>
            </FilterSection>

            <Separator />

            <FilterSection title="برند">
                <div className="space-y-0.5">
                    {brands.map((brand, index) => (
                        <FilterOption
                            key={brand}
                            label={brand}
                            count={["۱۲", "۸", "۱۵", "۱۰", "۶"][index]}
                        />
                    ))}
                </div>
            </FilterSection>

            <Separator />

            <FilterSection title="وضعیت موجودی">
                <div className="space-y-0.5">
                    <FilterOption label="فقط کالاهای موجود" />
                    <FilterOption label="دارای تخفیف" />
                </div>
            </FilterSection>

            <Separator />

            <FilterSection title="حداقل امتیاز">
                <div className="space-y-0.5">
                    {["۴ و بالاتر", "۳ و بالاتر", "۲ و بالاتر"].map((rating) => (
                        <FilterOption key={rating} label={rating} />
                    ))}
                </div>
            </FilterSection>

            <Button type="button" className="mt-5 w-full rounded-xl">
                اعمال فیلترها
            </Button>
        </aside>
    );
}