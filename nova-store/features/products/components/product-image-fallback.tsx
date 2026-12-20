import { ImageOff } from "lucide-react";

export function ProductImageFallback({
    className = "",
}: {
    className?: string;
}) {
    return (
        <div
            aria-label="تصویر این محصول در فروشگاه موجود نیست"
            role="img"
            className={`flex flex-col items-center justify-center gap-3 bg-gradient-to-br from-blue-50 via-white to-slate-100 p-4 text-slate-500 dark:from-slate-900 dark:via-slate-900 dark:to-slate-800 dark:text-slate-400 ${className}`}
        >
            <span className="flex size-14 items-center justify-center rounded-2xl border border-white bg-white/80 text-primary shadow-sm dark:border-slate-700 dark:bg-slate-800 sm:size-16">
                <ImageOff aria-hidden="true" className="size-7 opacity-75 sm:size-8" strokeWidth={1.5} />
            </span>
            <span className="max-w-40 text-center text-[10px] font-medium leading-5 text-slate-500 dark:text-slate-400 sm:text-xs">
                تصویر محصول در دسترس نیست
            </span>
        </div>
    );
}
