"use client";

import { useState } from "react";
import Image from "next/image";
import {
    ArrowLeft,
    ArrowRight,
    Check,
    CheckCircle2,
    CreditCard,
    MapPin,
    Minus,
    PackageCheck,
    Plus,
    ShieldCheck,
    ShoppingBag,
    TicketPercent,
    Trash2,
    Truck,
    Wallet,
} from "lucide-react";

type Step = 1 | 2 | 3 | 4;

const products = [
    {
        id: 1,
        name: "گوشی موبایل NOVA Pro",
        variant: "مشکی · حافظه ۲۵۶ گیگابایت",
        image: "/images/phone-nova-pro_1788692977.webp",
        price: 32_900_000,
        oldPrice: 35_500_000,
        quantity: 1,
    },
    {
        id: 2,
        name: "هدفون بی‌سیم NOVA",
        variant: "سفید · گارانتی ۱۸ ماهه",
        image: "/images/headphones_1754835753.webp",
        price: 2_490_000,
        oldPrice: 2_990_000,
        quantity: 1,
    },
];

const formatPrice = (price: number) =>
    `${price.toLocaleString("fa-IR")} تومان`;

const steps = [
    { id: 1, title: "سبد خرید", icon: ShoppingBag },
    { id: 2, title: "اطلاعات ارسال", icon: MapPin },
    { id: 3, title: "پرداخت", icon: CreditCard },
    { id: 4, title: "اتمام سفارش", icon: CheckCircle2 },
];

function CheckoutSteps({ currentStep }: { currentStep: Step }) {
    return (
        <div className="mb-8 rounded-2xl border border-border bg-card p-4 sm:p-6">
            <div className="flex items-start justify-between">
                {steps.map((step, index) => {
                    const Icon = step.icon;
                    const isCompleted = currentStep > step.id;
                    const isActive = currentStep === step.id;

                    return (
                        <div
                            key={step.id}
                            className="relative flex flex-1 flex-col items-center gap-2 text-center"
                        >
                            {index !== 0 && (
                                <div
                                    className={`absolute left-[calc(50%+24px)] right-[calc(50%+24px)] top-5 h-px sm:left-[calc(50%+30px)] sm:right-[calc(50%+30px)] ${currentStep >= step.id
                                        ? "bg-primary"
                                        : "bg-border"
                                        }`}
                                />
                            )}

                            <div
                                className={`relative z-10 flex size-10 items-center justify-center rounded-full border transition-colors sm:size-11 ${isCompleted
                                    ? "border-primary bg-primary text-primary-foreground"
                                    : isActive
                                        ? "border-primary bg-primary/10 text-primary"
                                        : "border-border bg-background text-muted-foreground"
                                    }`}
                            >
                                {isCompleted ? (
                                    <Check className="size-5" />
                                ) : (
                                    <Icon className="size-5" />
                                )}
                            </div>

                            <span
                                className={`text-[10px] font-medium sm:text-sm ${isActive || isCompleted
                                    ? "text-foreground"
                                    : "text-muted-foreground"
                                    }`}
                            >
                                {step.title}
                            </span>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}

function CartItem({
    product,
}: {
    product: (typeof products)[number];
}) {
    return (
        <article className="flex gap-3 border-b border-border py-5 last:border-b-0 sm:gap-5">
            <div className="relative size-24 shrink-0 overflow-hidden rounded-xl bg-muted sm:size-32">
                <Image
                    src={product.image}
                    alt={product.name}
                    fill
                    sizes="(max-width: 640px) 96px, 128px"
                    className="object-contain p-2"
                />
            </div>

            <div className="flex min-w-0 flex-1 flex-col justify-between gap-3">
                <div>
                    <h3 className="font-semibold leading-6">{product.name}</h3>
                    <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
                        {product.variant}
                    </p>
                    <span className="mt-2 inline-flex items-center gap-1 text-xs text-emerald-600">
                        <CheckCircle2 className="size-3.5" />
                        موجود در انبار
                    </span>
                </div>

                <div className="flex flex-wrap items-end justify-between gap-3">
                    <div>
                        <p className="text-xs text-muted-foreground line-through">
                            {formatPrice(product.oldPrice)}
                        </p>
                        <p className="mt-1 text-sm font-bold sm:text-base">
                            {formatPrice(product.price)}
                        </p>
                    </div>

                    <div className="flex items-center gap-3 rounded-lg border border-border px-2 py-1.5">
                        <button
                            type="button"
                            aria-label="افزایش تعداد"
                            className="text-muted-foreground transition hover:text-foreground"
                        >
                            <Plus className="size-4" />
                        </button>
                        <span className="min-w-4 text-center text-sm">
                            {product.quantity.toLocaleString("fa-IR")}
                        </span>
                        <button
                            type="button"
                            aria-label="کاهش تعداد"
                            className="text-muted-foreground transition hover:text-foreground"
                        >
                            <Minus className="size-4" />
                        </button>
                    </div>
                </div>
            </div>

            <button
                type="button"
                aria-label="حذف محصول"
                className="hidden h-fit text-muted-foreground transition hover:text-destructive sm:block"
            >
                <Trash2 className="size-4" />
            </button>
        </article>
    );
}

function OrderSummary({
    currentStep,
    onContinue,
    onBack,
}: {
    currentStep: Step;
    onContinue: () => void;
    onBack: () => void;
}) {
    const subtotal = products.reduce(
        (total, product) => total + product.price * product.quantity,
        0,
    );

    const discount = products.reduce(
        (total, product) =>
            total + (product.oldPrice - product.price) * product.quantity,
        0,
    );

    const shipping = 0;
    const total = subtotal + shipping;

    const buttonLabel: Record<Step, string> = {
        1: "ادامه فرایند خرید",
        2: "ادامه و انتخاب پرداخت",
        3: "پرداخت و ثبت سفارش",
        4: "بازگشت به فروشگاه",
    };

    return (
        <aside className="h-fit rounded-2xl border border-border bg-card p-5 sm:p-6 lg:sticky lg:top-24">
            <h2 className="text-lg font-bold">خلاصه سفارش</h2>

            <div className="mt-5 space-y-4 text-sm">
                <div className="flex items-center justify-between gap-3">
                    <span className="text-muted-foreground">قیمت محصولات</span>
                    <span>{formatPrice(subtotal + discount)}</span>
                </div>

                <div className="flex items-center justify-between gap-3">
                    <span className="flex items-center gap-1.5 text-muted-foreground">
                        <TicketPercent className="size-4" />
                        تخفیف محصولات
                    </span>
                    <span className="font-medium text-emerald-600">
                        {formatPrice(discount)}
                    </span>
                </div>

                <div className="flex items-center justify-between gap-3">
                    <span className="text-muted-foreground">هزینه ارسال</span>
                    <span className="font-medium text-emerald-600">
                        رایگان
                    </span>
                </div>

                <div className="border-t border-dashed border-border" />

                <div className="flex items-center justify-between gap-3">
                    <span className="font-semibold">مبلغ قابل پرداخت</span>
                    <span className="text-lg font-bold">
                        {formatPrice(total)}
                    </span>
                </div>
            </div>

            <div className="mt-5 flex gap-2 rounded-xl bg-muted/60 p-3 text-xs leading-6 text-muted-foreground">
                <ShieldCheck className="mt-1 size-4 shrink-0 text-primary" />
                خرید امن با تضمین اصالت و سلامت کالا
            </div>

            {currentStep < 4 ? (
                <button
                    type="button"
                    onClick={onContinue}
                    className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3.5 text-sm font-semibold text-primary-foreground transition hover:opacity-90"
                >
                    {buttonLabel[currentStep]}
                    <ArrowLeft className="size-4" />
                </button>
            ) : (
                <button
                    type="button"
                    onClick={onBack}
                    className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3.5 text-sm font-semibold text-primary-foreground transition hover:opacity-90"
                >
                    {buttonLabel[currentStep]}
                    <ArrowLeft className="size-4" />
                </button>
            )}

            {currentStep > 1 && currentStep < 4 && (
                <button
                    type="button"
                    onClick={onBack}
                    className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-border px-4 py-3 text-sm font-medium transition hover:bg-muted"
                >
                    <ArrowRight className="size-4" />
                    مرحله قبل
                </button>
            )}

            <p className="mt-4 text-center text-xs leading-6 text-muted-foreground">
                هزینه نهایی در این نمونه نمایشی است.
            </p>
        </aside>
    );
}

function CartContent() {
    return (
        <div className="rounded-2xl border border-border bg-card px-4 sm:px-6">
            <div className="flex items-center justify-between border-b border-border py-5">
                <h2 className="font-bold">محصولات سبد خرید</h2>
                <span className="text-sm text-muted-foreground">
                    ۲ محصول
                </span>
            </div>

            {products.map((product) => (
                <CartItem key={product.id} product={product} />
            ))}

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border py-4">
                <button
                    type="button"
                    className="flex items-center gap-2 text-sm text-muted-foreground transition hover:text-destructive"
                >
                    <Trash2 className="size-4" />
                    حذف همه محصولات
                </button>

                <span className="flex items-center gap-2 text-xs text-emerald-600">
                    <Truck className="size-4" />
                    ارسال رایگان برای این سفارش
                </span>
            </div>
        </div>
    );
}

function ShippingContent() {
    return (
        <div className="rounded-2xl border border-border bg-card p-4 sm:p-6">
            <div className="flex items-center justify-between gap-3">
                <div>
                    <h2 className="text-lg font-bold">اطلاعات گیرنده</h2>
                    <p className="mt-1 text-sm text-muted-foreground">
                        اطلاعات ارسال سفارش را وارد کنید.
                    </p>
                </div>
                <MapPin className="size-6 text-primary" />
            </div>

            <div className="mt-6 grid gap-5 sm:grid-cols-2">
                <Field label="نام و نام خانوادگی" placeholder="مثلاً عرفان غلامی" />
                <Field label="شماره موبایل" placeholder="۰۹۱۲۱۲۳۴۵۶۷" />
                <Field label="استان" placeholder="استان را انتخاب کنید" />
                <Field label="شهر" placeholder="شهر را انتخاب کنید" />
                <Field label="کد پستی" placeholder="کد پستی ۱۰ رقمی" />
                <Field label="پلاک و واحد" placeholder="پلاک و شماره واحد" />
                <div className="sm:col-span-2">
                    <Field
                        label="آدرس کامل"
                        placeholder="خیابان، کوچه، پلاک و سایر جزئیات"
                    />
                </div>
            </div>

            <div className="mt-6 rounded-xl border border-border p-4">
                <div className="flex items-start gap-3">
                    <input
                        id="default-address"
                        type="checkbox"
                        className="mt-1 size-4 accent-primary"
                    />
                    <label htmlFor="default-address" className="text-sm">
                        <span className="font-medium">آدرس پیش‌فرض</span>
                        <span className="mt-1 block text-xs leading-5 text-muted-foreground">
                            این آدرس را برای سفارش‌های بعدی نیز استفاده می‌کنم.
                        </span>
                    </label>
                </div>
            </div>

            <div className="mt-5 flex items-start gap-3 rounded-xl bg-muted/60 p-4">
                <Truck className="mt-0.5 size-5 shrink-0 text-primary" />
                <div>
                    <p className="text-sm font-medium">ارسال عادی</p>
                    <p className="mt-1 text-xs leading-5 text-muted-foreground">
                        زمان تحویل تخمینی: ۲ تا ۴ روز کاری
                    </p>
                </div>
                <span className="mr-auto text-sm font-semibold text-emerald-600">
                    رایگان
                </span>
            </div>
        </div>
    );
}

function Field({
    label,
    placeholder,
}: {
    label: string;
    placeholder: string;
}) {
    return (
        <label className="block">
            <span className="mb-2 block text-sm font-medium">{label}</span>
            <input
                type="text"
                placeholder={placeholder}
                className="h-12 w-full rounded-xl border border-input bg-background px-3 text-sm outline-none transition placeholder:text-muted-foreground/70 focus:border-primary focus:ring-2 focus:ring-primary/15"
            />
        </label>
    );
}

function PaymentContent() {
    return (
        <div className="rounded-2xl border border-border bg-card p-4 sm:p-6">
            <h2 className="text-lg font-bold">روش پرداخت</h2>
            <p className="mt-1 text-sm text-muted-foreground">
                روش پرداخت سفارش خود را انتخاب کنید.
            </p>

            <div className="mt-6 space-y-3">
                <label className="flex cursor-pointer items-center gap-4 rounded-xl border border-primary bg-primary/5 p-4">
                    <input
                        type="radio"
                        name="payment"
                        defaultChecked
                        className="size-4 accent-primary"
                    />
                    <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-background">
                        <CreditCard className="size-5 text-primary" />
                    </div>
                    <div className="flex-1">
                        <p className="text-sm font-semibold">پرداخت آنلاین</p>
                        <p className="mt-1 text-xs leading-5 text-muted-foreground">
                            پرداخت با کارت بانکی از طریق درگاه پرداخت
                        </p>
                    </div>
                    <CheckCircle2 className="size-5 text-primary" />
                </label>

                <label className="flex cursor-pointer items-center gap-4 rounded-xl border border-border p-4 transition hover:bg-muted/50">
                    <input
                        type="radio"
                        name="payment"
                        className="size-4 accent-primary"
                    />
                    <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-muted">
                        <Wallet className="size-5 text-muted-foreground" />
                    </div>
                    <div className="flex-1">
                        <p className="text-sm font-semibold">کیف پول</p>
                        <p className="mt-1 text-xs leading-5 text-muted-foreground">
                            پرداخت با موجودی کیف پول
                        </p>
                    </div>
                </label>
            </div>

            <div className="mt-6 flex gap-3 rounded-xl bg-muted/60 p-4">
                <ShieldCheck className="size-5 shrink-0 text-primary" />
                <p className="text-xs leading-6 text-muted-foreground">
                    اطلاعات بانکی شما در این نمونه نمایشی دریافت یا ذخیره نمی‌شود.
                    پرداخت واقعی هنوز پیاده‌سازی نشده است.
                </p>
            </div>
        </div>
    );
}

function ResultContent() {
    return (
        <div className="rounded-2xl border border-border bg-card px-5 py-12 text-center sm:px-10">
            <div className="mx-auto flex size-20 items-center justify-center rounded-full bg-emerald-500/10">
                <PackageCheck className="size-10 text-emerald-600" />
            </div>

            <h2 className="mt-6 text-xl font-bold sm:text-2xl">
                سفارش شما با موفقیت ثبت شد!
            </h2>
            <p className="mx-auto mt-3 max-w-md text-sm leading-7 text-muted-foreground">
                از خرید شما از NOVA سپاسگزاریم. جزئیات سفارش در این قسمت نمایش داده
                می‌شود. این صفحه صرفاً یک نمونه نمایشی است و سفارشی ثبت نشده است.
            </p>

            <div className="mx-auto mt-8 max-w-sm rounded-xl bg-muted/60 p-5 text-sm">
                <div className="flex items-center justify-between gap-3">
                    <span className="text-muted-foreground">شماره سفارش</span>
                    <span className="font-semibold">—</span>
                </div>
                <div className="mt-4 flex items-center justify-between gap-3">
                    <span className="text-muted-foreground">وضعیت پرداخت</span>
                    <span className="font-medium text-amber-600">نمایشی</span>
                </div>
            </div>
        </div>
    );
}

export function CheckoutFlow() {
    const [currentStep, setCurrentStep] = useState<Step>(1);

    const titles: Record<Step, string> = {
        1: "سبد خرید",
        2: "اطلاعات ارسال",
        3: "پرداخت سفارش",
        4: "نتیجه سفارش",
    };

    const descriptions: Record<Step, string> = {
        1: "محصولات انتخاب‌شده را بررسی کنید.",
        2: "اطلاعات تحویل سفارش را تکمیل کنید.",
        3: "روش پرداخت موردنظر خود را انتخاب کنید.",
        4: "وضعیت سفارش خود را مشاهده کنید.",
    };

    return (
        <main className="min-h-[70vh] bg-background">
            <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
                <div className="mb-6">
                    <p className="text-sm text-muted-foreground">
                        خانه <span className="mx-2">/</span> فرایند خرید
                    </p>
                    <div className="mt-5">
                        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
                            {titles[currentStep]}
                        </h1>
                        <p className="mt-2 text-sm text-muted-foreground">
                            {descriptions[currentStep]}
                        </p>
                    </div>
                </div>

                <CheckoutSteps currentStep={currentStep} />

                {currentStep === 4 ? (
                    <ResultContent />
                ) : (
                    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
                        <section className="min-w-0">
                            {currentStep === 1 && <CartContent />}
                            {currentStep === 2 && <ShippingContent />}
                            {currentStep === 3 && <PaymentContent />}
                        </section>

                        <OrderSummary
                            currentStep={currentStep}
                            onContinue={() =>
                                setCurrentStep((step) => Math.min(4, step + 1) as Step)
                            }
                            onBack={() =>
                                setCurrentStep((step) => Math.max(1, step - 1) as Step)
                            }
                        />
                    </div>
                )}

                <div className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-3 text-xs text-muted-foreground">
                    <span className="flex items-center gap-2">
                        <ShieldCheck className="size-4" />
                        خرید امن
                    </span>
                    <span className="flex items-center gap-2">
                        <Truck className="size-4" />
                        ارسال مطمئن
                    </span>
                    <span className="flex items-center gap-2">
                        <CheckCircle2 className="size-4" />
                        تضمین اصالت کالا
                    </span>
                </div>
            </div>
        </main>
    );
}