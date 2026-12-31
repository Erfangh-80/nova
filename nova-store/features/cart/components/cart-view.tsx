"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useMutation, useMutationState, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, ArrowRight, Check, MapPin, Plus, ShoppingBag } from "lucide-react";
import { PersianNumberFlow } from "@/features/products/components/persian-number-flow";
import { AdminDialog } from "@/features/admin/components/admin-dialog";
import { getBrowserApiClient } from "@/lib/api/browser";
import type { ApiSchemas } from "@/lib/api/types";
import { ProductImageView } from "@/features/products/components/product-image-view";
import { ProductCartControl } from "@/features/products/components/product-cart-control";
import { primaryProductImage } from "@/features/products/utils/product-image-url";
import { queryKeys } from "@/lib/query/keys";
import { formatPrice } from "@/features/products/utils/format-price";
import { productDetailHref } from "@/features/products/utils/product-detail-url";
import { AddressFormDialog } from "@/features/account/components/addresses/address-form-dialog";
import { AddressesView } from "@/features/account/components/addresses/addresses-view";

const stepLabels = ["نشانی تحویل", "بازبینی سفارش", "ثبت سفارش"] as const;
type Address = ApiSchemas["Address"];
type Order = ApiSchemas["Order"];
type Cart = ApiSchemas["Cart"];

function addressTitle(address: Address) {
    return address.title || `${address.province}، ${address.city}`;
}

function sameAttempt(
    order: Order,
    address: Pick<Address, "receiverName" | "receiverPhone" | "province" | "city" | "address" | "postalCode">,
    snapshot: Array<{ productId: string; quantity: number }>,
) {
    const addressMatches = order.address.receiverName === address.receiverName
        && order.address.receiverPhone === address.receiverPhone
        && order.address.province === address.province
        && order.address.city === address.city
        && order.address.address === address.address
        && order.address.postalCode === address.postalCode;
    const items = order.items.map(item => ({ productId: item.productId, quantity: item.quantity })).sort((a, b) => (a.productId ?? "").localeCompare(b.productId ?? ""));
    const expected = [...snapshot].sort((a, b) => a.productId.localeCompare(b.productId));
    return addressMatches && items.length === expected.length && items.every((item, index) => item.productId === expected[index]?.productId && item.quantity === expected[index]?.quantity);
}

function StepIndicator({ current }: { current: 1 | 2 | 3 }) {
    return <ol aria-label="مراحل ثبت سفارش" className="grid grid-cols-3">
        {stepLabels.map((label, index) => {
            const step = index + 1;
            const active = step === current;
            const done = step < current;
            return <li key={label} aria-current={active ? "step" : undefined} className="relative flex min-w-0 flex-col items-center gap-2 text-center">
                {index < stepLabels.length - 1 && <span aria-hidden="true" className={`absolute right-1/2 top-4 h-px w-full border-t border-dashed ${done ? "border-emerald-500" : "border-slate-300 dark:border-white/20"}`} />}
                <span className={`relative z-10 flex size-8 items-center justify-center rounded-full border text-xs font-bold ${active ? "border-primary bg-primary text-primary-foreground" : done ? "border-emerald-600 bg-emerald-600 text-white" : "border-slate-200 bg-white text-slate-400 dark:border-white/15 dark:bg-[#171923]"}`}>{done ? <Check aria-hidden="true" size={15} /> : step.toLocaleString("fa-IR")}</span>
                <span className={`max-w-full px-1 text-[11px] leading-5 sm:text-sm ${active ? "font-bold text-primary" : done ? "font-medium text-emerald-700 dark:text-emerald-300" : "text-slate-500"}`}>{label}</span>
            </li>;
        })}
    </ol>;
}

function ErrorMessage({ children }: { children: React.ReactNode }) {
    return <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm leading-6 text-rose-700 dark:border-rose-400/20 dark:bg-rose-500/10 dark:text-rose-300">{children}</p>;
}

export function CartView() {
    const router = useRouter();
    const queryClient = useQueryClient();
    const [addressId, setAddressId] = useState("");
    const [step, setStep] = useState<1 | 2 | 3>(1);
    const [addressModalOpen, setAddressModalOpen] = useState(false);
    const [addressCreated, setAddressCreated] = useState(false);
    const [clearDialogOpen, setClearDialogOpen] = useState(false);
    const [submitError, setSubmitError] = useState<string | null>(null);
    const submitLock = useRef(false);
    const knownOrderIds = useRef<Set<string> | null>(null);
    const attempt = useRef<{ address: Pick<Address, "receiverName" | "receiverPhone" | "province" | "city" | "address" | "postalCode">; snapshot: Array<{ productId: string; quantity: number }> } | null>(null);

    const cart = useQuery({
        queryKey: queryKeys.cart(),
        queryFn: async () => (await getBrowserApiClient().get<ApiSchemas["CartResponse"]>("/cart")).data.data,
    });
    const addresses = useQuery({
        queryKey: queryKeys.account.addresses(),
        queryFn: async () => (await getBrowserApiClient().get<ApiSchemas["AddressListResponse"]>("/users/me/addresses")).data.data,
    });
    const orders = useQuery({
        queryKey: queryKeys.account.orders(),
        queryFn: async () => (await getBrowserApiClient().get<ApiSchemas["OrderListResponse"]>("/orders")).data.data,
    });

    useEffect(() => {
        if (orders.data && knownOrderIds.current === null) knownOrderIds.current = new Set(orders.data.map(order => order.id));
    }, [orders.data]);

    const clear = useMutation({
        mutationFn: () => getBrowserApiClient().delete<ApiSchemas["CartResponse"]>("/cart"),
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: queryKeys.cart() });
            setClearDialogOpen(false);
        },
    });
    const checkout = useMutation({
        mutationFn: async (selectedAddressId: string) => (await getBrowserApiClient().post<ApiSchemas["OrderResponse"], ApiSchemas["CreateOrderRequest"]>("/orders", { body: { addressId: selectedAddressId } })).data.data,
        onSuccess: async order => {
            submitLock.current = false;
            setSubmitError(null);
            await Promise.all([
                queryClient.invalidateQueries({ queryKey: queryKeys.cart() }),
                queryClient.invalidateQueries({ queryKey: queryKeys.account.orders() }),
            ]);
            router.push(`/checkout/confirmation/${encodeURIComponent(order.id)}`);
        },
        onError: async () => {
            const currentAttempt = attempt.current;
            await Promise.all([cart.refetch(), orders.refetch()]);
            const refreshedCart = queryClient.getQueryData<Cart>(queryKeys.cart());
            const refreshedOrders = queryClient.getQueryData<ApiSchemas["Order"][]>(queryKeys.account.orders());
            const newOrder = knownOrderIds.current
                ? refreshedOrders?.find(order => !knownOrderIds.current?.has(order.id))
                : undefined;
            if (currentAttempt && refreshedCart?.items.length === 0 && newOrder && sameAttempt(newOrder, currentAttempt.address, currentAttempt.snapshot)) {
                router.push(`/checkout/confirmation/${encodeURIComponent(newOrder.id)}`);
                return;
            }
            submitLock.current = false;
            setSubmitError("ثبت سفارش تأیید نشد. وضعیت سبد دوباره بررسی شد؛ اگر اقلام هنوز در سبد هستند، می‌توانید دوباره تلاش کنید.");
        },
    });

    const selectedAddressId = addressId || addresses.data?.find(address => address.isDefault)?.id || addresses.data?.[0]?.id || "";
    const selectedAddress = addresses.data?.find(address => address.id === selectedAddressId) ?? null;
    const cartRequestFailed = clear.isError;
    const quantityMutations = useMutationState({ filters: { mutationKey: ["cart", "product-quantity"], status: "pending" } });
    const quantityPending = quantityMutations.length > 0;

    if (cart.isPending) return <p role="status" className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 dark:border-white/10 dark:bg-[#171923]">در حال دریافت سبد خرید...</p>;
    if (cart.isError) return <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center dark:border-white/10 dark:bg-[#171923]"><ErrorMessage>دریافت سبد خرید ناموفق بود.</ErrorMessage><button type="button" onClick={() => void cart.refetch()} className="mt-3 text-sm underline">تلاش دوباره</button></div>;
    const currentCart = cart.data;
    if (currentCart.items.length === 0) return <section className="flex min-h-80 flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white px-4 py-12 text-center dark:border-white/15 dark:bg-[#171923]"><span className="flex size-16 items-center justify-center rounded-full bg-slate-100 dark:bg-white/[0.05]"><ShoppingBag aria-hidden="true" className="size-7 text-slate-400" /></span><h2 className="mt-4 font-bold">سبد خرید خالی است</h2><p className="mt-2 text-sm text-slate-500">محصولات موردنیاز را انتخاب کنید تا اینجا ببینید.</p><Link className="mt-4 inline-flex min-h-10 items-center rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground" href="/products">مشاهده محصولات</Link></section>;

    function continueToReview() {
        if (!selectedAddress) {
            setSubmitError("برای ادامه یک نشانی معتبر انتخاب کنید.");
            return;
        }
        if (quantityPending) {
            setSubmitError("لطفاً تا پایان به‌روزرسانی تعداد کالاها صبر کنید.");
            return;
        }
        setSubmitError(null);
        setStep(2);
    }

    function prepareFinalConfirmation() {
        if (!selectedAddress) {
            setStep(1);
            setSubmitError("نشانی انتخاب‌شده دیگر در دسترس نیست؛ یک نشانی معتبر انتخاب کنید.");
            return;
        }
        if (quantityPending) {
            setSubmitError("لطفاً تا پایان به‌روزرسانی تعداد کالاها صبر کنید.");
            return;
        }
        setSubmitError(null);
        setStep(3);
    }

    function placeOrder() {
        if (submitLock.current || checkout.isPending) return;
        if (!selectedAddress || !currentCart.items.length) {
            setStep(1);
            setSubmitError("نشانی تحویل و اقلام سبد را پیش از ثبت نهایی بررسی کنید.");
            return;
        }
        submitLock.current = true;
        attempt.current = {
            address: {
                receiverName: selectedAddress.receiverName,
                receiverPhone: selectedAddress.receiverPhone,
                province: selectedAddress.province,
                city: selectedAddress.city,
                address: selectedAddress.address,
                postalCode: selectedAddress.postalCode,
            },
            snapshot: currentCart.items.map(item => ({ productId: item.productId, quantity: item.quantity })),
        };
        setSubmitError(null);
        checkout.mutate(selectedAddress.id);
    }

    return <div className="mx-auto max-w-6xl space-y-5">
        <header className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-white/10 dark:bg-[#171923] sm:p-6">
            <div className="flex flex-wrap items-end justify-between gap-3"><div><h1 className="text-xl font-extrabold">سبد خرید</h1><p className="mt-1 text-sm text-slate-500">اقلام انتخابی و ثبت سفارش</p></div><p className="text-sm text-slate-500"><span className="inline-flex min-w-12 justify-center tabular-nums"><PersianNumberFlow value={currentCart.totalQuantity} /></span> عدد کالا</p></div>
            <div className="mt-6"><StepIndicator current={step} /></div>
        </header>

        {submitError && <ErrorMessage>{submitError}</ErrorMessage>}
        {addressCreated && <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700 dark:border-emerald-400/20 dark:bg-emerald-500/10 dark:text-emerald-300">نشانی ذخیره و برای این سفارش انتخاب شد.</p>}

        <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
            <section className="space-y-3" aria-label="اقلام سبد خرید">
                {step < 3 ? <>
                    {currentCart.items.map(item => { const productHref = productDetailHref(item.product.slug); return <article key={item.id} className="flex min-w-0 flex-wrap items-center gap-4 rounded-2xl border border-slate-200 bg-white p-4 dark:border-white/10 dark:bg-[#171923] sm:p-5">
                        {productHref ? <Link href={productHref} aria-label={`مشاهده ${item.product.name}`} className="relative size-20 shrink-0 overflow-hidden rounded-xl bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:size-24">
                            <ProductImageView image={primaryProductImage(item.product.images)} productName={item.product.name} sizes="96px" />
                        </Link> : <span className="relative size-20 shrink-0 overflow-hidden rounded-xl bg-slate-50 sm:size-24"><ProductImageView image={primaryProductImage(item.product.images)} productName={item.product.name} sizes="96px" /></span>}
                        <div className="min-w-0 flex-1">{productHref ? <Link href={productHref} className="break-words text-sm font-bold hover:text-primary sm:text-base">{item.product.name}</Link> : <span className="break-words text-sm font-bold sm:text-base">{item.product.name}</span>}<p className="mt-1 text-xs text-slate-500">قیمت واحد {formatPrice(item.unitPrice)} تومان · موجودی {item.product.stock.toLocaleString("fa-IR")}</p></div>
                        <div className="min-w-28 text-left"><span className="text-[11px] text-slate-500">جمع ردیف</span><strong className="mt-1 block text-sm tabular-nums">{formatPrice(item.lineTotal)} <span className="text-xs font-normal">تومان</span></strong></div>
                        <div className="flex items-center gap-2" aria-label={`تعداد ${item.product.name}`}>
                            <ProductCartControl productId={item.productId} productName={item.product.name} stock={item.product.stock} isActive={item.product.stock > 0} showRemove />
                        </div>
                    </article>; })}
                    {step === 2 && selectedAddress && <section className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-white/10 dark:bg-[#171923] sm:p-5"><h2 className="flex items-center gap-2 text-sm font-bold"><MapPin aria-hidden="true" className="size-4 text-primary" />نشانی تحویل انتخاب‌شده</h2><p className="mt-2 text-sm font-semibold">{addressTitle(selectedAddress)} · {selectedAddress.receiverName} · {selectedAddress.receiverPhone}</p><p className="mt-1 break-words text-xs leading-6 text-slate-500">{selectedAddress.province}، {selectedAddress.city}، {selectedAddress.address}، پلاک {selectedAddress.plaque || "—"}، واحد {selectedAddress.unit || "—"}، کد پستی {selectedAddress.postalCode}</p></section>}
                </> : <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 dark:border-white/10 dark:bg-[#171923] sm:p-6">
                    <div><h2 className="font-bold">مرحلهٔ ۳ · تأیید و ثبت سفارش</h2><p className="mt-1 text-sm text-slate-500">نشانی و مبلغ را بررسی کنید و سپس صریحاً سفارش را ثبت کنید.</p></div>
                    {selectedAddress ? <div className="rounded-xl border border-slate-200 p-4 dark:border-white/10"><p className="text-xs text-slate-500">گیرنده و نشانی نهایی</p><p className="mt-2 text-sm font-semibold">{selectedAddress.receiverName} · {selectedAddress.receiverPhone}</p><p className="mt-1 break-words text-sm leading-6">{selectedAddress.province}، {selectedAddress.city}، {selectedAddress.address}، پلاک {selectedAddress.plaque || "—"}، واحد {selectedAddress.unit || "—"}</p><p className="mt-1 text-xs text-slate-500">کد پستی: {selectedAddress.postalCode}</p></div> : <ErrorMessage>نشانی معتبر در دسترس نیست.</ErrorMessage>}
                    <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 dark:divide-white/[0.07] dark:border-white/10">{currentCart.items.map(item => <div key={item.id} className="flex items-center justify-between gap-3 px-3 py-3 text-sm"><span className="min-w-0 break-words">{item.product.name} × <span className="inline-flex min-w-[3ch] justify-center tabular-nums"><PersianNumberFlow value={item.quantity} /></span></span><strong className="shrink-0 tabular-nums">{formatPrice(item.lineTotal)} تومان</strong></div>)}</div>
                    <p className="text-xs leading-5 text-slate-500">این مرحله پرداخت آنلاین نیست. سفارش واقعی در سامانه ایجاد می‌شود و وضعیت backend نمایش داده خواهد شد.</p>
                    {checkout.isPending && <p role="status" className="text-sm text-slate-500">در حال ثبت سفارش...</p>}
                </section>}
                {cartRequestFailed && <ErrorMessage>به‌روزرسانی سبد انجام نشد؛ وضعیت دوباره بررسی کنید و تلاش کنید.</ErrorMessage>}
            </section>

            <aside className="h-fit space-y-4 rounded-2xl border border-slate-200 bg-white p-5 dark:border-white/10 dark:bg-[#171923] sm:p-6">
                <h2 className="text-lg font-bold">خلاصه سفارش</h2>
                {currentCart.items.length > 0 && <button type="button" disabled={clear.isPending || quantityPending || checkout.isPending} onClick={() => { clear.reset(); setClearDialogOpen(true); }} className="min-h-9 text-xs font-semibold text-rose-600 underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 disabled:opacity-50">خالی کردن سبد</button>}
                <div className="space-y-4 text-sm">
                    <div className="flex items-center justify-between gap-3"><span className="text-slate-500">تعداد کالا</span><span className="inline-flex min-w-12 justify-end tabular-nums"><PersianNumberFlow value={currentCart.totalQuantity} /></span></div>
                    <div className="flex items-center justify-between gap-3"><span className="text-slate-500">جمع کالاها</span><span className="tabular-nums">{formatPrice(currentCart.totalPrice)} تومان</span></div>
                </div>
                <div className="border-t border-dashed border-slate-200 dark:border-white/15" />
                <div className="flex items-start justify-between gap-3"><div><p className="font-semibold">مبلغ فعلی سفارش</p><p className="mt-1 text-xs text-slate-500">بدون پرداخت آنلاین</p></div><p className="text-left text-base font-bold tabular-nums">{formatPrice(currentCart.totalPrice)} <span className="text-xs font-normal">تومان</span></p></div>

                {step === 1 && <div className="space-y-3 border-t border-slate-100 pt-4 dark:border-white/[0.07]">
                    <div className="flex items-center justify-between gap-2"><h3 className="text-sm font-bold">نشانی تحویل</h3><button type="button" onClick={() => setAddressModalOpen(true)} className="inline-flex min-h-9 items-center gap-1 rounded-lg px-2 text-xs font-semibold text-primary hover:bg-primary/5"><Plus aria-hidden="true" size={14} />افزودن</button></div>
                    {addresses.isPending ? <p role="status" className="text-xs text-slate-500">در حال دریافت نشانی‌ها...</p> : addresses.isError ? <div><p role="alert" className="text-xs text-rose-600">دریافت نشانی‌ها ناموفق بود.</p><button type="button" onClick={() => void addresses.refetch()} className="mt-1 min-h-8 text-xs underline">تلاش دوباره</button></div> : addresses.data.length === 0 ? <div className="rounded-xl border border-dashed p-3 text-xs text-slate-500"><p>برای ثبت سفارش ابتدا نشانی اضافه کنید.</p><button type="button" onClick={() => setAddressModalOpen(true)} className="mt-2 min-h-9 rounded-lg bg-primary px-3 font-semibold text-primary-foreground">ثبت نشانی</button></div> : <fieldset className="space-y-2"><legend className="sr-only">انتخاب نشانی ارسال</legend>{addresses.data.map(address => <label key={address.id} className={`flex cursor-pointer gap-2 rounded-xl border p-3 text-xs ${selectedAddressId === address.id ? "border-primary bg-primary/5" : "border-slate-200 dark:border-white/10"}`}><input type="radio" name="cart-address" value={address.id} checked={selectedAddressId === address.id} onChange={() => { setAddressId(address.id); setSubmitError(null); }} className="mt-0.5 size-4 shrink-0 accent-primary" /><span className="min-w-0"><span className="block break-words font-semibold">{addressTitle(address)}{address.isDefault ? " · پیش‌فرض" : ""}</span><span className="mt-1 block text-slate-500">{address.receiverName} · {address.receiverPhone}</span><span className="mt-1 block break-words leading-5 text-slate-500">{address.province}، {address.city}، {address.address}</span></span></label>)}</fieldset>}
                    <button type="button" disabled={!selectedAddress || addresses.isPending || addresses.isError || clear.isPending} onClick={continueToReview} className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground disabled:opacity-50">ادامه به بازبینی<ArrowLeft aria-hidden="true" size={16} /></button>
                </div>}
                {step === 2 && <div className="space-y-3 border-t border-slate-100 pt-4 dark:border-white/[0.07]"><p className="text-xs leading-5 text-slate-500">API فعلی محاسبه هزینه ارسال یا پرداخت آنلاین ارائه نمی‌کند.</p><button type="button" onClick={() => setStep(1)} className="inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-xl border border-slate-200 text-sm font-semibold dark:border-white/10"><ArrowRight aria-hidden="true" size={15} />بازگشت و ویرایش سبد</button><button type="button" disabled={!selectedAddress || clear.isPending} onClick={prepareFinalConfirmation} className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground disabled:opacity-50">ادامه به ثبت نهایی<ArrowLeft aria-hidden="true" size={16} /></button></div>}
                {step === 3 && <div className="space-y-3 border-t border-slate-100 pt-4 dark:border-white/[0.07]"><button type="button" disabled={checkout.isPending} onClick={() => setStep(2)} className="inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-xl border border-slate-200 text-sm font-semibold disabled:opacity-50 dark:border-white/10"><ArrowRight aria-hidden="true" size={15} />بازگشت به بازبینی</button><button type="button" disabled={!selectedAddress || checkout.isPending} onClick={placeOrder} className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground disabled:opacity-50">{checkout.isPending ? "در حال ثبت سفارش..." : <><Check aria-hidden="true" size={16} />ثبت سفارش</>}</button></div>}
                {checkout.isError && <ErrorMessage>ثبت سفارش تأیید نشد؛ وضعیت سبد دوباره بررسی شده و در صورت باقی‌ماندن اقلام می‌توانید دوباره تلاش کنید.</ErrorMessage>}
            </aside>
        </div>

        <AdminDialog
            open={clearDialogOpen}
            onOpenChange={open => {
                if (!open && clear.isPending) return;
                setClearDialogOpen(open);
            }}
            title="خالی کردن سبد خرید"
            description="با تأیید، همهٔ اقلام سبد خرید حذف خواهند شد."
            size="sm"
        >
            <div className="space-y-4">
                <p className="text-sm leading-6">آیا مطمئن هستید که همهٔ اقلام سبد خرید حذف شوند؟</p>
                {clear.isPending && <p role="status" className="text-sm text-slate-500">در حال خالی کردن سبد خرید...</p>}
                {clear.isError && <ErrorMessage>خالی کردن سبد خرید انجام نشد؛ اقلام حذف نشده‌اند. دوباره تلاش کنید.</ErrorMessage>}
                <div className="flex flex-wrap justify-end gap-2">
                    <button type="button" disabled={clear.isPending} onClick={() => setClearDialogOpen(false)} className="min-h-11 rounded-xl border border-slate-200 px-4 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-50 dark:border-white/10">انصراف</button>
                    <button type="button" disabled={clear.isPending} onClick={() => clear.mutate()} className="min-h-11 rounded-xl bg-destructive px-4 text-sm font-semibold text-destructive-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-destructive focus-visible:ring-offset-2 disabled:cursor-wait disabled:opacity-50">{clear.isPending ? "در حال خالی کردن..." : "بله، سبد خرید خالی شود"}</button>
                </div>
            </div>
        </AdminDialog>
        <AddressFormDialog open={addressModalOpen} onClose={() => setAddressModalOpen(false)}>
            <AddressesView formOnly onCreated={address => { setAddressId(address.id); setAddressCreated(true); setSubmitError(null); setAddressModalOpen(false); }} />
        </AddressFormDialog>
    </div>;
}
