"use client";

import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Check, MapPin, Plus, ShoppingBag } from "lucide-react";
import { getBrowserApiClient } from "@/lib/api/browser";
import type { ApiSchemas } from "@/lib/api/types";
import { ProductImageView } from "@/features/products/components/product-image-view";
import { primaryProductImage } from "@/features/products/utils/product-image-url";
import { queryKeys } from "@/lib/query/keys";
import { formatPrice } from "@/features/products/utils/format-price";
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
            return <li key={label} aria-current={active ? "step" : undefined} className="relative flex flex-col items-center gap-2 text-center">
                {index < stepLabels.length - 1 && <span aria-hidden="true" className={`absolute right-1/2 top-4 h-px w-full ${done ? "bg-rose-400" : "bg-slate-200 dark:bg-white/10"}`} />}
                <span className={`relative z-10 flex size-8 items-center justify-center rounded-full border text-xs font-bold ${active || done ? "border-rose-500 bg-rose-500 text-white" : "border-slate-200 bg-white text-slate-400 dark:border-white/15 dark:bg-[#171923]"}`}>{done ? <Check aria-hidden="true" size={15} /> : step.toLocaleString("fa-IR")}</span>
                <span className={`text-[11px] sm:text-sm ${active ? "font-bold text-rose-600 dark:text-rose-300" : "text-slate-500"}`}>{label}</span>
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

    const update = useMutation({
        mutationFn: ({ id, quantity }: { id: string; quantity: number }) => getBrowserApiClient().patch<ApiSchemas["CartResponse"], ApiSchemas["UpdateCartItemRequest"]>(`/cart/items/${encodeURIComponent(id)}`, { body: { quantity } }),
        onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.cart() }),
    });
    const remove = useMutation({
        mutationFn: (id: string) => getBrowserApiClient().delete(`/cart/items/${encodeURIComponent(id)}`),
        onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.cart() }),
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
    const cartRequestFailed = update.isError || remove.isError;

    if (cart.isPending) return <p role="status" className="rounded-2xl border p-8 text-center text-sm text-slate-500">در حال دریافت سبد خرید...</p>;
    if (cart.isError) return <div className="rounded-2xl border p-8 text-center"><ErrorMessage>دریافت سبد خرید ناموفق بود.</ErrorMessage><button type="button" onClick={() => void cart.refetch()} className="mt-3 text-sm underline">تلاش دوباره</button></div>;
    const currentCart = cart.data;
    if (currentCart.items.length === 0) return <section className="rounded-2xl border border-dashed p-12 text-center"><ShoppingBag className="mx-auto text-slate-400" /><h2 className="mt-3 font-bold">سبد خرید خالی است</h2><Link className="mt-4 inline-block text-sm text-rose-500" href="/products">مشاهده محصولات</Link></section>;

    function continueToReview() {
        if (!selectedAddress) {
            setSubmitError("برای ادامه یک نشانی معتبر انتخاب کنید.");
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

    return <div className="mx-auto max-w-5xl space-y-5">
        <header className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-white/10 dark:bg-[#171923] sm:p-6">
            <h1 className="text-xl font-extrabold">ثبت سفارش</h1>
            <p className="mt-1 text-sm text-slate-500">نشانی را انتخاب کنید، جزئیات را بازبینی و سفارش را نهایی کنید. پرداخت آنلاین در این فرایند انجام نمی‌شود.</p>
            <div className="mt-6"><StepIndicator current={step} /></div>
        </header>

        {submitError && <ErrorMessage>{submitError}</ErrorMessage>}
        {addressCreated && <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700 dark:border-emerald-400/20 dark:bg-emerald-500/10 dark:text-emerald-300">نشانی ذخیره و برای این سفارش انتخاب شد.</p>}
        {cartRequestFailed && <ErrorMessage>به‌روزرسانی سبد انجام نشد؛ پیش از ادامه دوباره تلاش کنید.</ErrorMessage>}

        {step === 1 && <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 dark:border-white/10 dark:bg-[#171923] sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="font-bold">مرحلهٔ ۱ · نشانی تحویل</h2><p className="mt-1 text-sm text-slate-500">نشانی‌ای را انتخاب کنید که سفارش برای آن ارسال شود.</p></div><button type="button" onClick={() => setAddressModalOpen(true)} className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-slate-200 px-3 text-sm font-semibold hover:border-rose-300 dark:border-white/10"><Plus size={16} />افزودن نشانی</button></div>
            {addresses.isPending ? <p role="status" className="rounded-xl bg-slate-50 p-5 text-center text-sm text-slate-500 dark:bg-white/[0.03]">در حال دریافت نشانی‌ها...</p> : addresses.isError ? <div><ErrorMessage>دریافت نشانی‌ها ناموفق بود.</ErrorMessage><button type="button" onClick={() => void addresses.refetch()} className="mt-2 text-sm underline">تلاش دوباره</button></div> : addresses.data.length === 0 ? <div className="rounded-xl border border-dashed p-6 text-center"><p className="text-sm text-slate-500">برای ادامه یک نشانی ثبت کنید.</p><button type="button" onClick={() => setAddressModalOpen(true)} className="mt-3 inline-flex min-h-10 items-center gap-2 rounded-xl bg-rose-500 px-4 text-sm font-semibold text-white"><Plus size={16} />ثبت نشانی</button></div> : <fieldset className="grid gap-3 md:grid-cols-2"><legend className="sr-only">انتخاب نشانی تحویل</legend>{addresses.data.map(address => <label key={address.id} className={`flex cursor-pointer gap-3 rounded-xl border p-4 transition-colors ${addressId === address.id ? "border-rose-400 bg-rose-50/60 dark:bg-rose-500/[0.06]" : "border-slate-200 dark:border-white/10"}`}><input type="radio" name="delivery-address" value={address.id} checked={selectedAddressId === address.id} onChange={() => { setAddressId(address.id); setSubmitError(null); }} className="mt-1 size-4 accent-rose-500" /><span className="min-w-0"><span className="flex flex-wrap items-center gap-2 font-semibold">{addressTitle(address)}{address.isDefault && <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300">پیش‌فرض</span>}</span><span className="mt-1 block text-xs leading-5 text-slate-500">{address.receiverName} · {address.receiverPhone}</span><span className="mt-1 block break-words text-xs leading-5 text-slate-600 dark:text-slate-300">{address.province}، {address.city}، {address.address}</span></span></label>)}</fieldset>}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4 dark:border-white/[0.07]"><p className="text-xs text-slate-500">{currentCart.totalQuantity.toLocaleString("fa-IR")} عدد کالا در سبد</p><button type="button" disabled={addresses.isPending || addresses.isError || !selectedAddress} onClick={continueToReview} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-rose-500 px-5 text-sm font-bold text-white disabled:opacity-50">ادامه به بازبینی<ArrowLeft size={16} /></button></div>
        </section>}

        {step === 2 && <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 dark:border-white/10 dark:bg-[#171923] sm:p-6">
            <div><h2 className="font-bold">مرحلهٔ ۲ · بازبینی سفارش</h2><p className="mt-1 text-sm text-slate-500">تعداد و مبالغ محصولات و نشانی تحویل را پیش از ثبت نهایی بررسی کنید.</p></div>
            <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 dark:divide-white/[0.07] dark:border-white/10">
                {currentCart.items.map(item => <article key={item.id} className="flex min-w-0 flex-wrap items-center gap-3 p-3 sm:gap-4 sm:p-4">
                    <div className="relative size-14 shrink-0 overflow-hidden rounded-lg bg-slate-50 dark:bg-white/[0.035]"><ProductImageView image={primaryProductImage(item.product.images)} productName={item.product.name} sizes="56px" /></div>
                    <div className="min-w-0 flex-1"><p className="break-words text-sm font-semibold">{item.product.name}</p><p className="mt-1 text-xs text-slate-500">{formatPrice(item.unitPrice)} تومان برای هر عدد</p></div>
                    <div className="text-sm">تعداد {item.quantity.toLocaleString("fa-IR")}</div>
                    <strong className="min-w-28 text-left text-sm">{formatPrice(item.lineTotal)} تومان</strong>
                    <div className="flex items-center gap-1"><button type="button" aria-label={`کاهش تعداد ${item.product.name}`} disabled={update.isPending || remove.isPending} onClick={() => item.quantity <= 1 ? remove.mutate(item.productId) : update.mutate({ id: item.productId, quantity: item.quantity - 1 })} className="size-8 rounded-lg border border-slate-200 disabled:opacity-40 dark:border-white/10">−</button><button type="button" aria-label={`افزایش تعداد ${item.product.name}`} disabled={update.isPending || item.quantity >= item.product.stock} onClick={() => update.mutate({ id: item.productId, quantity: item.quantity + 1 })} className="size-8 rounded-lg border border-slate-200 disabled:opacity-40 dark:border-white/10">＋</button></div>
                </article>)}
            </div>
            {selectedAddress ? <div className="rounded-xl border border-slate-200 p-4 dark:border-white/10"><h3 className="flex items-center gap-2 text-sm font-bold"><MapPin size={16} className="text-rose-500" />نشانی تحویل</h3><p className="mt-2 text-sm">{addressTitle(selectedAddress)} · {selectedAddress.receiverName} · {selectedAddress.receiverPhone}</p><p className="mt-1 break-words text-xs leading-5 text-slate-500">{selectedAddress.province}، {selectedAddress.city}، {selectedAddress.address}</p></div> : <ErrorMessage>نشانی انتخاب‌شده حذف یا غیرفعال شده است؛ به مرحلهٔ قبل برگردید.</ErrorMessage>}
            <div className="flex flex-wrap justify-between gap-3 rounded-xl bg-slate-50 p-4 dark:bg-white/[0.03]"><div><p className="text-xs text-slate-500">مبلغ فعلی محصولات</p><p className="mt-1 text-lg font-extrabold">{formatPrice(currentCart.totalPrice)} تومان</p></div><p className="max-w-sm self-center text-xs leading-5 text-slate-500">API فعلی محاسبهٔ هزینهٔ ارسال یا پرداخت آنلاین ارائه نمی‌کند؛ سفارش پس از تأیید با وضعیت واقعی «در انتظار بررسی» ثبت می‌شود.</p></div>
            <div className="flex flex-wrap justify-between gap-2 border-t border-slate-100 pt-4 dark:border-white/[0.07]"><button type="button" onClick={() => setStep(1)} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-slate-200 px-4 text-sm font-semibold dark:border-white/10"><ArrowRight size={16} />بازگشت به نشانی</button><button type="button" disabled={!selectedAddress || update.isPending || remove.isPending} onClick={prepareFinalConfirmation} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-rose-500 px-5 text-sm font-bold text-white disabled:opacity-50">ادامه به ثبت نهایی<ArrowLeft size={16} /></button></div>
        </section>}

        {step === 3 && <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 dark:border-white/10 dark:bg-[#171923] sm:p-6">
            <div><h2 className="font-bold">مرحلهٔ ۳ · تأیید و ثبت سفارش</h2><p className="mt-1 text-sm text-slate-500">با انتخاب ثبت سفارش، سفارش در backend ایجاد و وضعیت آن «در انتظار بررسی» خواهد بود.</p></div>
            <div className="rounded-xl border border-slate-200 p-4 dark:border-white/10"><p className="text-xs text-slate-500">گیرنده و نشانی نهایی</p>{selectedAddress ? <><p className="mt-2 text-sm font-semibold">{selectedAddress.receiverName} · {selectedAddress.receiverPhone}</p><p className="mt-1 break-words text-sm leading-6">{selectedAddress.province}، {selectedAddress.city}، {selectedAddress.address}</p></> : <p className="mt-2 text-sm text-rose-600">نشانی معتبر در دسترس نیست.</p>}</div>
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-rose-50 p-4 dark:bg-rose-500/[0.07]"><span className="text-sm font-semibold">مبلغ فعلی سبد</span><strong className="text-xl">{formatPrice(currentCart.totalPrice)} <span className="text-sm">تومان</span></strong></div>
            <p className="text-xs leading-5 text-slate-500">این مرحله پرداخت نیست. سفارش ایجاد می‌شود و فقط وضعیت واقعی backend نمایش داده خواهد شد.</p>
            {checkout.isPending && <p role="status" className="text-sm text-slate-500">در حال ثبت سفارش...</p>}
            <div className="flex flex-wrap justify-between gap-2 border-t border-slate-100 pt-4 dark:border-white/[0.07]"><button type="button" disabled={checkout.isPending} onClick={() => setStep(2)} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-slate-200 px-4 text-sm font-semibold disabled:opacity-50 dark:border-white/10"><ArrowRight size={16} />بازگشت به بازبینی</button><button type="button" disabled={!selectedAddress || checkout.isPending} onClick={placeOrder} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-rose-500 px-5 text-sm font-bold text-white disabled:opacity-50"><Check size={16} />ثبت سفارش</button></div>
        </section>}

        <AddressFormDialog open={addressModalOpen} onClose={() => setAddressModalOpen(false)}>
            <AddressesView formOnly onCreated={address => { setAddressId(address.id); setAddressCreated(true); setSubmitError(null); setAddressModalOpen(false); }} />
        </AddressFormDialog>
    </div>;
}
