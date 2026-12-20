import { ImageOff } from "lucide-react";

export function ProductImageFallback({
    className = "",
}: {
    className?: string;
}) {
    return (
        <div
            aria-label="تصویر محصول در دسترس نیست"
            role="img"
            className={`flex items-center justify-center bg-muted/40 text-muted-foreground ${className}`}
        >
            <ImageOff className="size-9 opacity-50" strokeWidth={1.4} />
        </div>
    );
}
