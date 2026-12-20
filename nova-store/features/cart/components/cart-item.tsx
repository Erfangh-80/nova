import Image from "next/image";
import { Minus, Plus, Trash2 } from "lucide-react";

type CartItemProps = {
    image: string;
    name: string;
    variant: string;
    price: string;
    originalPrice: string;
    discount: number;
    quantity: number;
};

export function CartItem({
    image,
    name,
    variant,
    price,
    originalPrice,
    discount,
    quantity,
}: CartItemProps) {
    return (
        <article className="flex flex-col gap-4 border-b border-border py-6 last:border-b-0 sm:flex-row sm:items-center">
            <div className="relative mx-auto aspect-square w-32 shrink-0 overflow-hidden rounded-2xl bg-muted sm:mx-0 sm:w-36">
                <Image
                    src={image}
                    alt={name}
                    fill
                    sizes="144px"
                    className="object-contain p-3"
                />
            </div>

            <div className="flex min-w-0 flex-1 flex-col gap-4">
                <div>
                    <h3 className="font-semibold leading-7">{name}</h3>
                    <p className="mt-1 text-sm text-muted-foreground">{variant}</p>

                    <div className="mt-3 flex items-center gap-2">
                        <span className="rounded-md bg-destructive/10 px-2 py-1 text-xs font-medium text-destructive">
                            {discount}٪ تخفیف
                        </span>

                        <span className="text-sm text-muted-foreground line-through">
                            {originalPrice} تومان
                        </span>
                    </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                        <div className="flex h-10 items-center rounded-xl border border-border">
                            <button
                                type="button"
                                aria-label="افزایش تعداد"
                                className="flex h-10 w-9 items-center justify-center rounded-r-xl transition hover:bg-muted"
                            >
                                <Plus className="size-4" />
                            </button>

                            <span className="min-w-8 text-center text-sm font-medium">
                                {quantity}
                            </span>

                            <button
                                type="button"
                                aria-label="کاهش تعداد"
                                className="flex h-10 w-9 items-center justify-center rounded-l-xl transition hover:bg-muted"
                            >
                                <Minus className="size-4" />
                            </button>
                        </div>

                        <button
                            type="button"
                            aria-label="حذف محصول"
                            className="flex size-10 items-center justify-center rounded-xl text-muted-foreground transition hover:bg-destructive/10 hover:text-destructive"
                        >
                            <Trash2 className="size-4" />
                        </button>
                    </div>

                    <div className="text-left">
                        <p className="font-bold">
                            {price}
                            <span className="mr-1 text-xs font-normal text-muted-foreground">
                                تومان
                            </span>
                        </p>
                    </div>
                </div>
            </div>
        </article>
    );
}