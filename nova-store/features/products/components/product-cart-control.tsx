"use client";

import { Minus, Plus, ShoppingCart, Trash2 } from "lucide-react";
import NumberFlow from "@number-flow/react";
import { useProductCartQuantity } from "@/features/cart/use-product-cart-quantity";

export function ProductCartControl({ productId, productName, stock, isActive, className = "", showRemove = false }: {
    productId: string;
    productName: string;
    stock: number;
    isActive: boolean;
    className?: string;
    showRemove?: boolean;
}) {
    const cart = useProductCartQuantity(productId, stock);
    const available = isActive && stock > 0;
    const disabled = !available || cart.isLoading || cart.isCartError || cart.isPending;
    const controlClass = "inline-flex size-11 shrink-0 items-center justify-center rounded-lg transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-wait disabled:opacity-50";
    const quantityWidth = `${Math.max(3, String(Math.max(stock, cart.quantity)).length)}ch`;

    return <div className={`min-w-0 ${className}`}>
        {cart.isLoading ? <p role="status" className="flex h-11 items-center justify-center text-xs text-muted-foreground">در حال دریافت سبد...</p> : cart.quantity > 0 ? <div className="flex min-h-11 items-center justify-between gap-2 rounded-xl border border-border px-2" aria-label={`تعداد ${productName} در سبد`}>
            <button type="button" disabled={disabled || !cart.canIncrease} aria-label={`افزایش تعداد ${productName}`} title="افزایش تعداد" className={controlClass} onClick={() => cart.setQuantity(cart.quantity + 1)}><Plus aria-hidden="true" size={17} /></button>
            <span aria-live="polite" aria-atomic="true" className="inline-flex shrink-0 justify-center text-center text-sm font-bold tabular-nums" style={{ width: quantityWidth }}><NumberFlow value={cart.quantity} locales="fa-IR" format={{ useGrouping: false }} transformTiming={{ duration: 180, easing: "ease-out" }} animated respectMotionPreference /></span>
            <button type="button" disabled={disabled} aria-label={`کاهش تعداد ${productName}`} title="کاهش تعداد" className={controlClass} onClick={() => cart.setQuantity(cart.quantity - 1)}><Minus aria-hidden="true" size={17} /></button>
            {showRemove && <button type="button" disabled={disabled} aria-label={`حذف ${productName} از سبد`} title="حذف محصول" className="inline-flex size-10 shrink-0 items-center justify-center rounded-lg text-destructive hover:bg-destructive/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-destructive disabled:opacity-50" onClick={() => cart.setQuantity(0)}><Trash2 aria-hidden="true" size={16} /></button>}
            <span className="text-[10px] font-medium text-emerald-700 dark:text-emerald-300">در سبد</span>
        </div> : <button type="button" disabled={disabled} onClick={() => cart.setQuantity(1)} className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-primary px-3 text-xs font-semibold text-primary-foreground transition hover:opacity-90 disabled:cursor-wait disabled:opacity-50 sm:text-sm"><ShoppingCart aria-hidden="true" size={16} />{cart.isPending ? "در حال افزودن..." : available ? "افزودن به سبد خرید" : "ناموجود"}</button>}
        {cart.isPending && cart.quantity > 0 && <p role="status" className="mt-1 text-center text-[11px] text-muted-foreground">در حال به‌روزرسانی تعداد...</p>}
        {cart.isError && <div className="mt-1 flex flex-wrap items-center justify-center gap-2 text-center"><p role="alert" className="text-xs text-destructive">{cart.errorMessage}</p><button type="button" onClick={() => void cart.refetch()} className="min-h-8 rounded px-2 text-xs font-semibold underline">تلاش دوباره</button></div>}
    </div>;
}
