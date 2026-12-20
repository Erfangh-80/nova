"use client";

import { useState } from "react";
import { MapPin, Plus, Pencil, Trash2, Check } from "lucide-react";

type Address = {
    id: number;
    title: string;
    recipient: string;
    phone: string;
    address: string;
    postalCode: string;
    isDefault: boolean;
};

const initial: Address[] = [
    {
        id: 1,
        title: "خانه",
        recipient: "محمد رضایی",
        phone: "۰۹۱۲۳۴۵۶۷۸۹",
        address: "تهران، خیابان ولیعصر، کوچه نمونه، پلاک ۱۲، واحد ۳",
        postalCode: "۱۴۳۵۶۷۸۹۰۱",
        isDefault: true,
    },
    {
        id: 2,
        title: "محل کار",
        recipient: "محمد رضایی",
        phone: "۰۹۱۲۳۴۵۶۷۸۹",
        address: "تهران، خیابان مطهری، ساختمان نمونه، طبقه دوم",
        postalCode: "۱۵۸۷۶۴۳۲۱۰",
        isDefault: false,
    },
];

export function AddressesView() {
    const [addresses, setAddresses] = useState(initial);
    const [show, setShow] = useState(false);
    const [editing, setEditing] = useState<number | null>(null);
    const [title, setTitle] = useState("");
    const [address, setAddress] = useState("");
    const [postal, setPostal] = useState("");

    function openNew() {
        setEditing(null);
        setTitle("");
        setAddress("");
        setPostal("");
        setShow(true);
    }

    function edit(a: Address) {
        setEditing(a.id);
        setTitle(a.title);
        setAddress(a.address);
        setPostal(a.postalCode);
        setShow(true);
    }

    function save(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault();
        if (!title.trim() || !address.trim()) return;

        if (editing !== null) {
            setAddresses((old) =>
                old.map((a) =>
                    a.id === editing
                        ? {
                            ...a,
                            title: title.trim(),
                            address: address.trim(),
                            postalCode: postal.trim(),
                        }
                        : a
                )
            );
        } else {
            setAddresses((old) => [
                ...old,
                {
                    id: Date.now(),
                    title: title.trim(),
                    recipient: "محمد رضایی",
                    phone: "۰۹۱۲۳۴۵۶۷۸۹",
                    address: address.trim(),
                    postalCode: postal.trim(),
                    isDefault: old.length === 0,
                },
            ]);
        }

        setShow(false);
    }

    return (
        <div className="space-y-5">
            {/* Header */}
            <section className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white p-5 sm:flex-row sm:items-center dark:border-white/[0.07] dark:bg-[#171923]">
                <div>
                    <h2 className="text-lg font-extrabold">آدرس‌های من</h2>
                    <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                        آدرس‌های ارسال سفارش را مدیریت کنید.
                    </p>
                </div>
                <button
                    onClick={openNew}
                    className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-rose-500 px-4 text-sm font-semibold text-white hover:bg-rose-600"
                >
                    <Plus size={17} /> افزودن آدرس
                </button>
            </section>

            {/* Form */}
            {show && (
                <form
                    onSubmit={save}
                    className="space-y-4 rounded-2xl border border-slate-200/80 bg-white p-5 dark:border-white/[0.07] dark:bg-[#171923]"
                >
                    <h3 className="font-bold">{editing ? "ویرایش آدرس" : "آدرس جدید"}</h3>

                    <div className="grid gap-3 sm:grid-cols-2">
                        <label className="space-y-2 text-sm">
                            <span className="text-slate-500">عنوان آدرس</span>
                            <input
                                value={title}
                                onChange={(e) => setTitle(e.target.value)}
                                required
                                placeholder="مثلاً خانه"
                                className="h-11 w-full rounded-xl border border-slate-200 bg-transparent px-3 outline-none focus:border-rose-300 dark:border-white/10"
                            />
                        </label>
                        <label className="space-y-2 text-sm">
                            <span className="text-slate-500">کد پستی</span>
                            <input
                                value={postal}
                                onChange={(e) => setPostal(e.target.value)}
                                placeholder="کد پستی ۱۰ رقمی"
                                className="h-11 w-full rounded-xl border border-slate-200 bg-transparent px-3 outline-none focus:border-rose-300 dark:border-white/10"
                            />
                        </label>
                    </div>

                    <label className="block space-y-2 text-sm">
                        <span className="text-slate-500">نشانی کامل</span>
                        <textarea
                            value={address}
                            onChange={(e) => setAddress(e.target.value)}
                            required
                            rows={3}
                            placeholder="استان، شهر، خیابان، پلاک و واحد"
                            className="w-full rounded-xl border border-slate-200 bg-transparent p-3 outline-none focus:border-rose-300 dark:border-white/10"
                        />
                    </label>

                    <div className="flex gap-2">
                        <button className="h-10 rounded-xl bg-rose-500 px-4 text-sm font-semibold text-white">
                            ذخیره آدرس
                        </button>
                        <button
                            type="button"
                            onClick={() => setShow(false)}
                            className="h-10 rounded-xl border border-slate-200 px-4 text-sm dark:border-white/10"
                        >
                            انصراف
                        </button>
                    </div>
                </form>
            )}

            {/* Address list */}
            <section className="grid gap-3 xl:grid-cols-2">
                {addresses.map((a) => (
                    <article
                        key={a.id}
                        className="rounded-2xl border border-slate-200/80 bg-white p-5 dark:border-white/[0.07] dark:bg-[#171923]"
                    >
                        <div className="flex items-start justify-between gap-3">
                            <div className="flex items-center gap-3">
                                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-50 text-rose-500 dark:bg-rose-500/10">
                                    <MapPin size={19} />
                                </span>
                                <div>
                                    <h3 className="font-bold">{a.title}</h3>
                                    <p className="mt-1 text-xs text-slate-400">{a.recipient}</p>
                                </div>
                            </div>
                            {a.isDefault && (
                                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1.5 text-[11px] font-semibold text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400">
                                    <Check size={13} /> پیش‌فرض
                                </span>
                            )}
                        </div>

                        <p className="mt-4 text-sm leading-7 text-slate-600 dark:text-slate-300">
                            {a.address}
                        </p>

                        <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-xs text-slate-400">
                            <span>تلفن: {a.phone}</span>
                            <span>کد پستی: {a.postalCode || "ثبت نشده"}</span>
                        </div>

                        <div className="mt-4 flex flex-wrap gap-4 border-t border-slate-100 pt-4 dark:border-white/[0.06]">
                            <button
                                onClick={() => edit(a)}
                                className="inline-flex items-center gap-1.5 text-xs text-slate-500 hover:text-rose-500"
                            >
                                <Pencil size={14} /> ویرایش
                            </button>
                            <button
                                onClick={() =>
                                    setAddresses((old) => old.filter((x) => x.id !== a.id))
                                }
                                className="inline-flex items-center gap-1.5 text-xs text-slate-500 hover:text-rose-500"
                            >
                                <Trash2 size={14} /> حذف
                            </button>
                            <button
                                onClick={() =>
                                    setAddresses((old) =>
                                        old.map((x) => ({ ...x, isDefault: x.id === a.id }))
                                    )
                                }
                                className="mr-auto text-xs text-slate-500 hover:text-rose-500"
                            >
                                انتخاب پیش‌فرض
                            </button>
                        </div>
                    </article>
                ))}
            </section>
        </div>
    );
}