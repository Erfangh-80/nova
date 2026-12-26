"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, MapPin, Plus, Trash2 } from "lucide-react";
import { getBrowserApiClient } from "@/lib/api/browser";
import type { ApiSchemas } from "@/lib/api/types";
import { queryKeys } from "@/lib/query/keys";

const key = queryKeys.account.addresses();
type Address = ApiSchemas["Address"];
type AddressInput = ApiSchemas["CreateAddressRequest"];
const empty: AddressInput = { title: "", receiverName: "", receiverPhone: "", province: "", city: "", address: "", postalCode: "", unit: null, plaque: null };

export function AddressesView() {
    const qc = useQueryClient(); const query = useQuery({ queryKey: key, queryFn: async () => (await getBrowserApiClient().get<ApiSchemas["AddressListResponse"]>("/users/me/addresses")).data.data });
    const [form, setForm] = useState<AddressInput>(empty); const [editing, setEditing] = useState<string | null>(null);
    const refresh = () => qc.invalidateQueries({ queryKey: key });
    const save = useMutation({
        mutationFn: async () => {
            const normalized = Object.fromEntries(Object.entries(form).map(([field, value]) => [
                field,
                (field === "unit" || field === "plaque") && value === "" ? null : value,
            ])) as AddressInput;
            if (editing) {
                const update = Object.fromEntries(Object.entries(form)
                    .filter(([field, value]) => value !== null && (value !== "" || field === "unit" || field === "plaque"))
                    .map(([field, value]) => [field, (field === "unit" || field === "plaque") && value === "" ? null : value])) as ApiSchemas["UpdateAddressRequest"];
                return getBrowserApiClient().patch<ApiSchemas["AddressResponse"], ApiSchemas["UpdateAddressRequest"]>(`/users/me/addresses/${encodeURIComponent(editing)}`, { body: update });
            }
            return getBrowserApiClient().post<ApiSchemas["AddressResponse"], AddressInput>("/users/me/addresses", { body: normalized });
        },
        onSuccess: () => { setForm(empty); setEditing(null); void refresh(); },
    });
    const remove = useMutation({ mutationFn: (id: string) => getBrowserApiClient().delete(`/users/me/addresses/${encodeURIComponent(id)}`), onSuccess: refresh });
    const makeDefault = useMutation({ mutationFn: (id: string) => getBrowserApiClient().patch(`/users/me/addresses/${encodeURIComponent(id)}/default`), onSuccess: refresh });
    function edit(item: Address) { setEditing(item.id); setForm({ title: item.title, receiverName: item.receiverName, receiverPhone: item.receiverPhone, province: item.province, city: item.city, address: item.address, postalCode: item.postalCode, unit: item.unit, plaque: item.plaque }); }
    return <div className="space-y-5"><section className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-5 dark:border-white/10 dark:bg-[#171923]"><div><h2 className="text-lg font-extrabold">آدرس‌های من</h2><p className="mt-1 text-sm text-slate-500">آدرس‌های ثبت‌شده در حساب شما</p></div><button onClick={() => { setEditing(null); setForm(empty); }} className="inline-flex h-10 items-center gap-2 rounded-xl bg-rose-500 px-4 text-sm font-bold text-white"><Plus size={16}/>آدرس جدید</button></section>
        <form onSubmit={e => { e.preventDefault(); save.mutate(); }} className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-5 sm:grid-cols-2 dark:border-white/10 dark:bg-[#171923]"><h3 className="sm:col-span-2 font-bold">{editing ? "ویرایش آدرس" : "ثبت آدرس"}</h3>{(["title","receiverName","receiverPhone","province","city","postalCode","address","unit","plaque"] as const).map(field => <label key={field} className={`space-y-1 text-xs text-slate-500 ${field === "address" ? "sm:col-span-2" : ""}`}><span>{({title:"عنوان",receiverName:"نام گیرنده",receiverPhone:"تلفن (09xxxxxxxxx)",province:"استان",city:"شهر",postalCode:"کد پستی ۱۰ رقمی",address:"نشانی",unit:"واحد",plaque:"پلاک"} as const)[field]}</span>{field === "address" ? <textarea required minLength={5} maxLength={1000} value={form.address} onChange={e=>setForm({...form,address:e.target.value})} className="min-h-20 w-full rounded-xl border border-slate-200 bg-transparent p-3 text-sm dark:border-white/10"/> : <input required={!['unit','plaque'].includes(field)} minLength={field === "receiverName" ? 2 : undefined} maxLength={field === "unit" || field === "plaque" ? 30 : field === "receiverPhone" ? 11 : field === "postalCode" ? 10 : field === "receiverName" ? 150 : 100} pattern={field === "receiverPhone" ? "09[0-9]{9}" : field === "postalCode" ? "[0-9]{10}" : undefined} inputMode={field === "receiverPhone" || field === "postalCode" ? "numeric" : undefined} value={form[field] ?? ""} onChange={e=>setForm({...form,[field]:e.target.value})} className="h-10 w-full rounded-xl border border-slate-200 bg-transparent px-3 text-sm dark:border-white/10"/>}</label>)}<button disabled={save.isPending} className="h-10 rounded-xl bg-rose-500 px-4 text-sm font-bold text-white disabled:opacity-50">{save.isPending?"در حال ذخیره...":"ذخیره"}</button>{save.isSuccess&&<p role="status" className="text-sm text-emerald-600">آدرس با موفقیت ذخیره شد.</p>}{save.isError&&<p role="alert" className="text-sm text-rose-600">ذخیره آدرس ناموفق بود؛ اطلاعات را بررسی کنید.</p>}{(remove.isError||makeDefault.isError)&&<p role="alert" className="text-sm text-rose-600">عملیات آدرس ناموفق بود؛ دوباره تلاش کنید.</p>}</form>
        {query.isPending?<p role="status">در حال دریافت آدرس‌ها...</p>:query.isError?<div className="rounded-2xl border p-8 text-center"><p role="alert" className="text-rose-600">دریافت آدرس‌ها ناموفق بود.</p><button type="button" onClick={() => void query.refetch()} className="mt-3 text-sm underline">تلاش دوباره</button></div>:query.data.length?<section className="grid gap-3 xl:grid-cols-2">{query.data.map(a=><article key={a.id} className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-white/10 dark:bg-[#171923]"><div className="flex items-center gap-3"><MapPin className="text-rose-500"/><div><h3 className="font-bold">{a.title} {a.isDefault&&<span className="mr-2 text-xs text-emerald-600"><Check size={13} className="inline"/> پیش‌فرض</span>}</h3><p className="text-xs text-slate-500">{a.receiverName} · {a.receiverPhone}</p></div></div><p className="mt-4 text-sm leading-7">{a.province}، {a.city}، {a.address}، پلاک {a.plaque||"—"}، واحد {a.unit||"—"}</p><p className="mt-2 text-xs text-slate-500">کد پستی: {a.postalCode}</p><div className="mt-4 flex gap-4 border-t pt-3 text-xs dark:border-white/10"><button onClick={()=>edit(a)}>ویرایش</button><button disabled={remove.isPending} onClick={()=>remove.mutate(a.id)} className="text-rose-600 disabled:opacity-50"><Trash2 className="ml-1 inline" size={14}/>{remove.isPending?"در حال حذف...":"حذف"}</button>{!a.isDefault&&<button disabled={makeDefault.isPending} onClick={()=>makeDefault.mutate(a.id)} className="mr-auto disabled:opacity-50">{makeDefault.isPending?"در حال ثبت...":"انتخاب پیش‌فرض"}</button>}</div></article>)}</section>:<p className="rounded-2xl border border-dashed p-10 text-center text-sm text-slate-500">هنوز آدرسی ثبت نشده است.</p>}
    </div>;
}
