"use client";

import { useCallback, useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, MapPin, Plus, Trash2 } from "lucide-react";
import { getBrowserApiClient } from "@/lib/api/browser";
import type { ApiSchemas } from "@/lib/api/types";
import { queryKeys } from "@/lib/query/keys";
import { AddressLocationPicker } from "./address-location-picker";
import { AddressFormDialog } from "./address-form-dialog";

const addressQueryKey = queryKeys.account.addresses();
type Address = ApiSchemas["Address"];
type CreateAddressRequest = ApiSchemas["CreateAddressRequest"];
type AddressForm = Omit<CreateAddressRequest, "title" | "latitude" | "longitude" | "isDefault"> & {
    title: string;
    latitude: number | null;
    longitude: number | null;
};
type AddressField = keyof AddressForm;
type FieldErrors = Partial<Record<AddressField, string>>;

const emptyForm: AddressForm = {
    title: "",
    receiverName: "",
    receiverPhone: "",
    province: "",
    city: "",
    address: "",
    postalCode: "",
    unit: null,
    plaque: null,
    latitude: null,
    longitude: null,
};

const fieldLabels: Record<AddressField, string> = {
    title: "عنوان نشانی (اختیاری)",
    receiverName: "نام و نام خانوادگی گیرنده",
    receiverPhone: "شماره تماس گیرنده",
    province: "استان",
    city: "شهر",
    postalCode: "کد پستی",
    address: "نشانی کامل",
    unit: "واحد (اختیاری)",
    plaque: "شماره پلاک (اختیاری)",
    latitude: "عرض جغرافیایی",
    longitude: "طول جغرافیایی",
};

const inputClassName = "h-11 w-full rounded-xl border border-slate-200 bg-transparent px-3 text-sm text-slate-900 outline-none transition-colors placeholder:text-slate-400 focus-visible:border-rose-400 focus-visible:ring-2 focus-visible:ring-rose-400/20 aria-[invalid=true]:border-rose-500 aria-[invalid=true]:focus-visible:ring-rose-400/20 dark:border-white/10 dark:text-slate-100 dark:placeholder:text-slate-500";
const optionalFields = new Set<AddressField>(["title", "unit", "plaque", "latitude", "longitude"]);

function validateAddress(form: AddressForm): FieldErrors {
    const errors: FieldErrors = {};
    if (form.title.trim().length > 100) errors.title = "عنوان نشانی نباید بیشتر از ۱۰۰ نویسه باشد.";
    if (form.receiverName.trim().length < 2) errors.receiverName = "نام و نام خانوادگی گیرنده را وارد کنید.";
    if (!/^09\d{9}$/.test(form.receiverPhone)) errors.receiverPhone = "شماره تماس باید با ۰۹ شروع شود و ۱۱ رقم داشته باشد.";
    if (!form.province.trim()) errors.province = "استان را وارد کنید.";
    if (!form.city.trim()) errors.city = "شهر را وارد کنید.";
    if (!/^\d{10}$/.test(form.postalCode)) errors.postalCode = "کد پستی باید ۱۰ رقم باشد.";
    if (form.address.trim().length < 5) errors.address = "نشانی کامل را وارد کنید.";
    if (form.latitude !== null && (form.latitude < -90 || form.latitude > 90)) errors.latitude = "عرض جغرافیایی باید بین ۹۰- و ۹۰ باشد.";
    if (form.longitude !== null && (form.longitude < -180 || form.longitude > 180)) errors.longitude = "طول جغرافیایی باید بین ۱۸۰- و ۱۸۰ باشد.";
    if ((form.latitude === null) !== (form.longitude === null)) {
        errors.latitude = "هر دو مختصات باید با هم انتخاب شوند.";
        errors.longitude = "هر دو مختصات باید با هم انتخاب شوند.";
    }
    return errors;
}

function toRequest(form: AddressForm, editing: boolean): CreateAddressRequest {
    const title = form.title.trim();
    const base = {
        receiverName: form.receiverName.trim(),
        receiverPhone: form.receiverPhone.trim(),
        province: form.province.trim(),
        city: form.city.trim(),
        address: form.address.trim(),
        postalCode: form.postalCode.trim(),
        unit: form.unit?.trim() || null,
        plaque: form.plaque?.trim() || null,
        ...(editing || title ? { title: title || null } : {}),
    };

    if (editing || (form.latitude !== null && form.longitude !== null)) {
        return { ...base, latitude: form.latitude, longitude: form.longitude };
    }
    return base;
}

function fieldId(field: AddressField) {
    return `address-${field}`;
}

function FormField({
    field,
    value,
    placeholder,
    error,
    onChange,
    inputMode,
    pattern,
    maxLength,
    className = "",
    multiline = false,
}: {
    field: AddressField;
    value: string;
    placeholder: string;
    error?: string;
    onChange: (value: string) => void;
    inputMode?: "text" | "numeric" | "tel";
    pattern?: string;
    maxLength?: number;
    className?: string;
    multiline?: boolean;
}) {
    const id = fieldId(field);
    const errorId = `${id}-error`;
    const describedBy = error ? errorId : undefined;

    return (
        <label htmlFor={id} className={`block min-w-0 space-y-1.5 ${className}`}>
            <span className="sr-only">{fieldLabels[field]}</span>
            {multiline ? (
                <textarea
                    id={id}
                    dir="rtl"
                    aria-label={fieldLabels[field]}
                    aria-invalid={Boolean(error)}
                    aria-describedby={describedBy}
                    required
                    minLength={5}
                    maxLength={1000}
                    placeholder={placeholder}
                    value={value}
                    onChange={event => onChange(event.target.value)}
                    className={`${inputClassName} h-auto min-h-28 resize-y py-3 leading-6`}
                />
            ) : (
                <input
                    id={id}
                    dir="rtl"
                    aria-label={fieldLabels[field]}
                    aria-invalid={Boolean(error)}
                    aria-describedby={describedBy}
                    required={!optionalFields.has(field)}
                    minLength={field === "receiverName" ? 2 : undefined}
                    maxLength={maxLength}
                    pattern={pattern}
                    inputMode={inputMode}
                    autoComplete={
                        field === "receiverName" ? "name"
                            : field === "receiverPhone" ? "tel"
                                : field === "province" ? "address-level1"
                                    : field === "city" ? "address-level2"
                                        : field === "postalCode" ? "postal-code"
                                            : "off"
                    }
                    placeholder={placeholder}
                    value={value}
                    onChange={event => onChange(event.target.value)}
                    className={inputClassName}
                />
            )}
            {error && <span id={errorId} role="alert" className="block text-xs leading-5 text-rose-600">{error}</span>}
        </label>
    );
}

export function AddressesView({
    formOnly = false,
    onCreated,
}: {
    formOnly?: boolean;
    onCreated?: (address: Address) => void;
} = {}) {
    const queryClient = useQueryClient();
    const addresses = useQuery({
        queryKey: addressQueryKey,
        queryFn: async () => (await getBrowserApiClient().get<ApiSchemas["AddressListResponse"]>("/users/me/addresses")).data.data,
    });
    const [form, setForm] = useState<AddressForm>(emptyForm);
    const [editingId, setEditingId] = useState<string | null>(null);
    const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
    const [newAddressOpen, setNewAddressOpen] = useState(false);
    const [successMessage, setSuccessMessage] = useState<string | null>(null);

    const refreshAddresses = () => queryClient.invalidateQueries({ queryKey: addressQueryKey });
    const saveAddress = useMutation({
        mutationFn: async ({ addressId, payload }: { addressId: string | null; payload: CreateAddressRequest }) => {
            if (addressId) {
                return getBrowserApiClient().patch<ApiSchemas["AddressResponse"], ApiSchemas["UpdateAddressRequest"]>(
                    `/users/me/addresses/${encodeURIComponent(addressId)}`,
                    { body: payload },
                );
            }
            return getBrowserApiClient().post<ApiSchemas["AddressResponse"], CreateAddressRequest>(
                "/users/me/addresses",
                { body: payload },
            );
        },
        onSuccess: async (response, variables) => {
            setForm(emptyForm);
            setEditingId(null);
            setFieldErrors({});
            await refreshAddresses();
            setSuccessMessage(variables.addressId ? "نشانی با موفقیت به‌روزرسانی شد." : "نشانی با موفقیت ذخیره شد.");
            if (!variables.addressId) {
                setNewAddressOpen(false);
                onCreated?.(response.data.data);
            }
        },
    });
    const removeAddress = useMutation({
        mutationFn: (addressId: string) => getBrowserApiClient().delete(`/users/me/addresses/${encodeURIComponent(addressId)}`),
        onSuccess: refreshAddresses,
    });
    const makeDefault = useMutation({
        mutationFn: (addressId: string) => getBrowserApiClient().patch(`/users/me/addresses/${encodeURIComponent(addressId)}/default`),
        onSuccess: refreshAddresses,
    });

    const updateField = useCallback(<K extends keyof AddressForm>(field: K, value: AddressForm[K]) => {
        setForm(current => ({ ...current, [field]: value }));
        setFieldErrors(current => ({ ...current, [field]: undefined }));
    }, []);

    function startNewAddress() {
        setSuccessMessage(null);
        setEditingId(null);
        setForm(emptyForm);
        setFieldErrors({});
        saveAddress.reset();
        setNewAddressOpen(true);
    }

    function editAddress(address: Address) {
        setSuccessMessage(null);
        setNewAddressOpen(false);
        setEditingId(address.id);
        setForm({
            title: address.title ?? "",
            receiverName: address.receiverName,
            receiverPhone: address.receiverPhone,
            province: address.province,
            city: address.city,
            address: address.address,
            postalCode: address.postalCode,
            unit: address.unit,
            plaque: address.plaque,
            latitude: address.latitude,
            longitude: address.longitude,
        });
        setFieldErrors({});
        saveAddress.reset();
    }

    function cancelEdit() {
        setEditingId(null);
        setForm(emptyForm);
        setFieldErrors({});
        saveAddress.reset();
    }

    function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const errors = validateAddress(form);
        setFieldErrors(errors);
        if (Object.keys(errors).length > 0) return;
        saveAddress.mutate({ addressId: editingId, payload: toRequest(form, Boolean(editingId)) });
    }

    const formMarkup = (
            <form onSubmit={handleSubmit} noValidate className="space-y-5 rounded-2xl border border-slate-200 bg-white p-4 dark:border-white/10 dark:bg-[#171923] sm:p-6">
                <div>
                    <h3 className="font-bold">{editingId ? "ویرایش آدرس" : "ثبت آدرس"}</h3>
                    <p className="mt-1 text-xs text-slate-500">عنوان دلخواه است؛ نام گیرنده و اطلاعات نشانی برای ثبت لازم‌اند.</p>
                </div>

                <fieldset className="space-y-3">
                    <legend className="text-sm font-semibold text-slate-700 dark:text-slate-200">عنوان و مشخصات گیرنده</legend>
                    <div className="grid gap-3 sm:grid-cols-2 sm:gap-4">
                        <FormField field="title" value={form.title} placeholder="مثلاً خانه یا محل کار" error={fieldErrors.title} onChange={value => updateField("title", value)} maxLength={100} />
                        <FormField field="receiverName" value={form.receiverName} placeholder="نام و نام خانوادگی گیرنده" error={fieldErrors.receiverName} onChange={value => updateField("receiverName", value)} maxLength={150} />
                        <FormField field="receiverPhone" value={form.receiverPhone} placeholder="09xxxxxxxxx" error={fieldErrors.receiverPhone} onChange={value => updateField("receiverPhone", value)} inputMode="tel" pattern="09[0-9]{9}" maxLength={11} />
                    </div>
                </fieldset>

                <fieldset className="space-y-3">
                    <legend className="text-sm font-semibold text-slate-700 dark:text-slate-200">نشانی پستی</legend>
                    <div className="grid gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
                        <FormField field="province" value={form.province} placeholder="استان" error={fieldErrors.province} onChange={value => updateField("province", value)} maxLength={100} />
                        <FormField field="city" value={form.city} placeholder="شهر" error={fieldErrors.city} onChange={value => updateField("city", value)} maxLength={100} />
                        <FormField field="postalCode" value={form.postalCode} placeholder="کد پستی ۱۰ رقمی" error={fieldErrors.postalCode} onChange={value => updateField("postalCode", value)} inputMode="numeric" pattern="[0-9]{10}" maxLength={10} />
                        <FormField field="address" value={form.address} placeholder="نشانی کامل را وارد کنید" error={fieldErrors.address} onChange={value => updateField("address", value)} maxLength={1000} className="sm:col-span-2 lg:col-span-3" multiline />
                        <FormField field="plaque" value={form.plaque ?? ""} placeholder="شماره پلاک (اختیاری)" onChange={value => updateField("plaque", value || null)} maxLength={30} />
                        <FormField field="unit" value={form.unit ?? ""} placeholder="واحد (اختیاری)" onChange={value => updateField("unit", value || null)} maxLength={30} />
                    </div>
                </fieldset>

                <AddressLocationPicker
                    latitude={form.latitude}
                    longitude={form.longitude}
                    onChange={(latitude, longitude) => {
                        updateField("latitude", latitude);
                        updateField("longitude", longitude);
                    }}
                />

                {(saveAddress.isError || removeAddress.isError || makeDefault.isError) && (
                    <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-400/20 dark:bg-rose-500/10 dark:text-rose-300">
                        عملیات آدرس انجام نشد. اطلاعات را بررسی کنید و دوباره تلاش کنید.
                    </p>
                )}
                {saveAddress.isSuccess && <p role="status" className="text-sm text-emerald-600">آدرس با موفقیت ذخیره شد.</p>}
                <div className="flex flex-wrap gap-2 border-t border-slate-100 pt-4 dark:border-white/[0.07]">
                    <button type="submit" disabled={saveAddress.isPending} className="inline-flex h-11 items-center justify-center rounded-xl bg-rose-500 px-5 text-sm font-bold text-white transition-colors hover:bg-rose-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400 focus-visible:ring-offset-2 disabled:cursor-wait disabled:opacity-60">
                        {saveAddress.isPending ? "در حال ذخیره..." : editingId ? "ذخیره تغییرات" : "ذخیره آدرس"}
                    </button>
                    {editingId && <button type="button" onClick={cancelEdit} disabled={saveAddress.isPending} className="inline-flex h-11 items-center justify-center rounded-xl border border-slate-200 px-5 text-sm font-semibold text-slate-700 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400 disabled:opacity-50 dark:border-white/10 dark:text-slate-200 dark:hover:bg-white/5">انصراف</button>}
                </div>
            </form>
    );

    if (formOnly) return formMarkup;

    return (
        <div className="space-y-5">
            <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-white/10 dark:bg-[#171923] sm:p-5">
                <div>
                    <h2 className="text-lg font-extrabold">آدرس‌های من</h2>
                    <p className="mt-1 text-sm text-slate-500">آدرس‌های ذخیره‌شده در حساب شما</p>
                </div>
                <button type="button" onClick={startNewAddress} className="inline-flex h-11 items-center gap-2 rounded-xl bg-rose-500 px-4 text-sm font-bold text-white transition-colors hover:bg-rose-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400 focus-visible:ring-offset-2">
                    <Plus aria-hidden="true" size={17} />
                    آدرس جدید
                </button>
            </section>

            {successMessage && <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700 dark:border-emerald-400/20 dark:bg-emerald-500/10 dark:text-emerald-300">{successMessage}</p>}
            {editingId ? formMarkup : <AddressFormDialog open={newAddressOpen} onClose={() => setNewAddressOpen(false)}>{formMarkup}</AddressFormDialog>}

            {addresses.isPending ? (
                <p role="status" className="rounded-2xl border border-slate-200 bg-white p-6 text-center text-sm text-slate-500 dark:border-white/10 dark:bg-[#171923]">در حال دریافت آدرس‌ها...</p>
            ) : addresses.isError ? (
                <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center dark:border-white/10 dark:bg-[#171923]">
                    <p role="alert" className="text-sm text-rose-600">دریافت آدرس‌ها ناموفق بود.</p>
                    <button type="button" onClick={() => void addresses.refetch()} className="mt-3 min-h-10 rounded-lg px-3 text-sm font-semibold underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400">تلاش دوباره</button>
                </div>
            ) : addresses.data.length === 0 ? (
                <p className="rounded-2xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500 dark:border-white/15">هنوز آدرسی ثبت نشده است.</p>
            ) : (
                <section aria-label="آدرس‌های ذخیره‌شده" className="grid gap-3 xl:grid-cols-2">
                    {addresses.data.map(address => (
                        <article key={address.id} className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 dark:border-white/10 dark:bg-[#171923] sm:p-5">
                            <div className="flex min-w-0 items-start gap-3">
                                <MapPin aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-rose-500" />
                                <div className="min-w-0 flex-1">
                                    <h3 className="break-words font-bold">{address.title || "نشانی"}{address.isDefault && <span className="mr-2 inline-flex items-center gap-1 text-xs font-medium text-emerald-600"><Check aria-hidden="true" size={13} />پیش‌فرض</span>}</h3>
                                    <p className="mt-1 break-words text-xs leading-5 text-slate-500">{address.receiverName} · {address.receiverPhone}</p>
                                </div>
                            </div>
                            <p className="mt-3 break-words text-sm leading-7">{address.province}، {address.city}، {address.address}، پلاک {address.plaque || "—"}، واحد {address.unit || "—"}</p>
                            <p className="mt-1 text-xs text-slate-500">کد پستی: {address.postalCode}</p>
                            {address.latitude !== null && address.longitude !== null && <p className="mt-1 text-xs text-slate-500">موقعیت نقشه ثبت شده است.</p>}
                            <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-slate-100 pt-3 text-xs dark:border-white/10">
                                <button type="button" onClick={() => editAddress(address)} className="min-h-9 rounded-md font-medium text-slate-700 underline-offset-4 hover:text-rose-600 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400 dark:text-slate-200">ویرایش</button>
                                <button type="button" disabled={removeAddress.isPending} onClick={() => removeAddress.mutate(address.id)} className="inline-flex min-h-9 items-center gap-1 rounded-md text-rose-600 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400 disabled:opacity-50"><Trash2 aria-hidden="true" size={14} />حذف</button>
                                {!address.isDefault && <button type="button" disabled={makeDefault.isPending} onClick={() => makeDefault.mutate(address.id)} className="mr-auto min-h-9 rounded-md font-medium text-slate-600 hover:text-rose-600 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400 disabled:opacity-50 dark:text-slate-300">انتخاب به‌عنوان پیش‌فرض</button>}
                            </div>
                        </article>
                    ))}
                </section>
            )}
        </div>
    );
}
