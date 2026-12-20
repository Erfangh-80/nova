import Link from "next/link";
import {
    Glasses,
    Sparkles,
    ShoppingBag,
    Watch,
    Heart,
    Shirt,
} from "lucide-react";

const categories = [
    {
        title: "عینک",
        icon: Glasses,
        background: "bg-stone-100",
        color: "text-stone-800",
    },
    {
        title: "عطر",
        icon: Sparkles,
        background: "bg-amber-50",
        color: "text-amber-800",
    },
    {
        title: "کیف",
        icon: ShoppingBag,
        background: "bg-orange-50",
        color: "text-orange-800",
    },
    {
        title: "ساعت",
        icon: Watch,
        background: "bg-slate-100",
        color: "text-slate-800",
    },
    {
        title: "عروسک",
        icon: Heart,
        background: "bg-rose-100",
        color: "text-rose-700",
    },
    {
        title: "پوشاک",
        icon: Shirt,
        background: "bg-violet-100",
        color: "text-violet-800",
    },
];

export function CategoryStrip() {
    return (
        <section aria-label="دسته‌بندی‌های فروشگاه">
            <div className="flex snap-x snap-mandatory gap-3 overflow-x-auto pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:gap-4">
                {categories.map((category) => {
                    const Icon = category.icon;

                    return (
                        <Link
                            key={category.title}
                            href="/products"
                            className={`group relative flex h-28 min-w-[108px] snap-start flex-col items-center justify-between overflow-hidden rounded-xl border border-border ${category.background} pt-3 shadow-sm transition duration-200 hover:-translate-y-1 hover:shadow-md sm:h-32 sm:min-w-0 sm:flex-1`}
                        >
                            <div className="flex flex-1 items-center justify-center">
                                <Icon
                                    className={`size-12 ${category.color} transition-transform duration-200 group-hover:scale-110 sm:size-14`}
                                    strokeWidth={1.5}
                                />
                            </div>

                            <div className="w-full bg-gradient-to-t from-black/70 to-black/0 px-2 pb-2 pt-5 text-center">
                                <span className="text-xs font-bold text-white sm:text-sm">
                                    {category.title}
                                </span>
                            </div>
                        </Link>
                    );
                })}
            </div>
        </section>
    );
}
