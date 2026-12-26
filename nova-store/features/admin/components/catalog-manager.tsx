"use client";

import { useCallback, useRef, useState, type SelectHTMLAttributes, type TextareaHTMLAttributes } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertCircle, Check, ChevronDown, CircleAlert, LoaderCircle, Package, Pencil, Plus, Save, Tags, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { AdminDialog } from "@/features/admin/components/admin-dialog";
import { AdminFormField, adminControlClass } from "@/features/admin/components/admin-form-field";
import { applyApiFieldErrors, getAdminSubmissionError } from "@/features/admin/form-errors";
import { ProductImageManager, type ProductImageDraft } from "@/features/admin/components/product-image-manager";
import { createProductBody, saveProductImageGallery } from "@/features/admin/product-image-api";
import { formatAdminPrice } from "@/features/admin/formatters";
import { categoryFormSchema, productFormSchema, type CategoryFormValues, type ProductFormValues } from "@/features/admin/schemas";
import { getBrowserApiClient } from "@/lib/api/browser";
import type { ApiSchemas } from "@/lib/api/types";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";

type Product = ApiSchemas["Product"];
type Category = ApiSchemas["Category"];
type ProductDialogState = { kind: "create" } | { kind: "edit"; product: Product } | null;
type Notice = { kind: "success" | "error"; message: string };

const emptyProduct: ProductFormValues = { name: "", slug: "", description: "", price: "", stock: 0, categoryId: "", status: "DRAFT", isActive: true };
const emptyCategory: CategoryFormValues = { name: "", slug: "", description: "", parentId: "" };

function Feedback({ kind, children }: { kind: "success" | "error"; children: string }) {
    const success = kind === "success";
    return <p role={success ? "status" : "alert"} className={`flex items-start gap-2.5 rounded-xl border px-4 py-3 text-sm leading-6 ${success ? "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-400/20 dark:bg-emerald-400/10 dark:text-emerald-200" : "border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-400/20 dark:bg-rose-500/10 dark:text-rose-200"}`}><span className="mt-0.5 shrink-0">{success ? <Check aria-hidden="true" className="size-4" /> : <AlertCircle aria-hidden="true" className="size-4" />}</span><span>{children}</span></p>;
}

function NoticeBanner({ notice, onDismiss }: { notice: Notice; onDismiss: () => void }) {
    return <div className="flex items-start justify-between gap-3"><Feedback kind={notice.kind}>{notice.message}</Feedback><button type="button" onClick={onDismiss} aria-label="بستن پیام" className="-mr-1 flex size-9 shrink-0 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400 dark:hover:bg-white/10"><X aria-hidden="true" className="size-4" /></button></div>;
}

function StatusBadge({ status, active = true }: { status: string; active?: boolean }) {
    const published = status === "PUBLISHED";
    const label = status === "PUBLISHED" ? "منتشرشده" : status === "DRAFT" ? "پیش‌نویس" : status;
    return <span className={`inline-flex w-fit items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${published && active ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300" : "bg-slate-100 text-slate-600 dark:bg-white/[0.07] dark:text-slate-300"}`}><span aria-hidden="true" className={`size-1.5 rounded-full ${published && active ? "bg-emerald-500" : "bg-slate-400"}`} />{active ? label : `${label} · غیرفعال`}</span>;
}

function SelectControl({ id, invalid, children, ...props }: SelectHTMLAttributes<HTMLSelectElement> & { invalid?: boolean }) {
    return <span className="relative block"><select id={id} aria-invalid={invalid || undefined} className={`${adminControlClass(Boolean(invalid))} appearance-none pl-10`} {...props}>{children}</select><ChevronDown aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" /></span>;
}

function TextareaControl({ className = "", ...props }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
    return <textarea {...props} className={`min-h-28 w-full resize-y rounded-xl border bg-white px-3 py-3 text-sm leading-6 text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-rose-400 focus:ring-2 focus:ring-rose-100 dark:bg-[#11131b] dark:text-slate-100 dark:focus:ring-rose-500/10 ${props["aria-invalid"] ? "border-rose-400" : "border-slate-200 dark:border-white/10"} ${className}`} />;
}

function LoadingState({ label }: { label: string }) {
    return <div role="status" className="flex items-center gap-3 rounded-2xl border border-slate-200/80 bg-white p-5 text-sm text-slate-600 dark:border-white/[0.07] dark:bg-[#171923] dark:text-slate-300"><LoaderCircle aria-hidden="true" className="size-5 animate-spin text-rose-500" />{label}</div>;
}

function LoadError({ message, onRetry }: { message: string; onRetry: () => void }) {
    return <Card role="alert" className="rounded-2xl border border-rose-200 bg-white p-5 ring-0 dark:border-rose-400/20 dark:bg-[#171923]"><div className="flex items-start gap-3"><CircleAlert aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-rose-500" /><div><p className="text-sm font-semibold">{message}</p><Button type="button" variant="outline" onClick={onRetry} className="mt-3 h-9 rounded-xl">تلاش دوباره</Button></div></div></Card>;
}

function EmptyState({ icon: Icon, title, description }: { icon: typeof Package; title: string; description: string }) {
    return <div className="flex flex-col items-center px-5 py-14 text-center"><span className="flex size-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-500 dark:bg-white/[0.06] dark:text-slate-400"><Icon aria-hidden="true" className="size-6" /></span><h3 className="mt-4 font-bold">{title}</h3><p className="mt-1 max-w-md text-sm leading-6 text-slate-500 dark:text-slate-400">{description}</p></div>;
}

export function ProductManager() {
    const queryClient = useQueryClient();
    const submissionLocked = useRef(false);
    const [dialog, setDialog] = useState<ProductDialogState>(null);
    const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);
    const [notice, setNotice] = useState<Notice | null>(null);
    const [searchInput, setSearchInput] = useState("");
    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState<"" | Product["status"]>("");
    const [activeFilter, setActiveFilter] = useState<"" | "true" | "false">("");
    const [sort, setSort] = useState<"newest" | "price_asc" | "price_desc">("newest");
    const [page, setPage] = useState(1);
    const productQuery = {
        page,
        limit: 20,
        sort,
        ...(search ? { search } : {}),
        ...(statusFilter ? { status: statusFilter } : {}),
        ...(activeFilter ? { isActive: activeFilter === "true" } : {}),
    };
    const products = useQuery({
        queryKey: ["admin", "products", productQuery],
        queryFn: async () => (await getBrowserApiClient().get<ApiSchemas["ProductListResponse"]>("/admin/products", { query: productQuery })).data,
    });
    const categories = useQuery({ queryKey: ["admin", "categories", "choices"], queryFn: async () => (await getBrowserApiClient().get<ApiSchemas["CategoryListResponse"]>("/categories", { query: { page: 1, limit: 100 } })).data });
    const [galleryImages, setGalleryImages] = useState<ProductImageDraft[]>([]);
    const [imageManagerReady, setImageManagerReady] = useState(true);
    const [uploadingImageKey, setUploadingImageKey] = useState<string | undefined>(undefined);
    const [uploadError, setUploadError] = useState<{ key: string; message: string } | undefined>(undefined);
    const handleGalleryChange = useCallback((images: ProductImageDraft[]) => setGalleryImages(images), []);
    const handleImageReadyChange = useCallback((ready: boolean) => setImageManagerReady(ready), []);
    const handleUploadingImage = useCallback((key: string | undefined) => setUploadingImageKey(key), []);
    const handleUploadError = useCallback((error: { key: string; message: string } | undefined) => setUploadError(error), []);
    const form = useForm<ProductFormValues>({ resolver: zodResolver(productFormSchema), defaultValues: emptyProduct, mode: "onSubmit" });
    const refreshProducts = async () => {
        const refetchType = page === 1 ? "active" : "none";
        setPage(1);
        await queryClient.invalidateQueries({ queryKey: ["admin", "products"], refetchType });
    };
    const createMutation = useMutation({ mutationFn: async ({ values, images }: { values: ProductFormValues; images: ProductImageDraft[] }) => getBrowserApiClient().post<ApiSchemas["ProductResponse"]>("/products", { body: createProductBody(values, images) }), onSuccess: refreshProducts });
    const updateMutation = useMutation({ mutationFn: async ({ id, values }: { id: string; values: ProductFormValues }) => getBrowserApiClient().patch<ApiSchemas["ProductResponse"], ApiSchemas["UpdateProductRequest"]>(`/products/${encodeURIComponent(id)}`, { body: { name: values.name, slug: values.slug, description: values.description, price: values.price, stock: values.stock, categoryId: values.categoryId, status: values.status, isActive: values.isActive } }), onSuccess: refreshProducts });
    const deleteMutation = useMutation({ mutationFn: (id: string) => getBrowserApiClient().delete(`/products/${encodeURIComponent(id)}`), onSuccess: refreshProducts });

    async function submitProduct(values: ProductFormValues) {
        if (submissionLocked.current) return;
        submissionLocked.current = true;
        setNotice(null);
        try {
            if (dialog?.kind === "edit") {
                await updateMutation.mutateAsync({ id: dialog.product.id, values });
                await saveProductImageGallery(dialog.product.id, galleryImages, handleGalleryChange, handleUploadingImage, handleUploadError);
                await Promise.all([
                    queryClient.invalidateQueries({ queryKey: ["admin", "product-images", dialog.product.id] }),
                    queryClient.invalidateQueries({ queryKey: ["cart"] }),
                    queryClient.invalidateQueries({ queryKey: ["favorites"] }),
                    queryClient.invalidateQueries({ queryKey: ["account", "orders"] }),
                ]);
                setNotice({ kind: "success", message: "تغییرات محصول و تصاویر ذخیره شد." });
            } else {
                await createMutation.mutateAsync({ values, images: galleryImages });
                setNotice({ kind: "success", message: "محصول ایجاد شد." });
            }
            setDialog(null);
            form.reset(emptyProduct);
            setGalleryImages([]);
            setImageManagerReady(true);
            setUploadingImageKey(undefined);
            setUploadError(undefined);
        } catch (error) {
            const hasFieldErrors = applyApiFieldErrors(error, form.setError);
            setNotice(hasFieldErrors ? null : { kind: "error", message: getAdminSubmissionError(error) });
        } finally {
            submissionLocked.current = false;
        }
    }

    async function deleteProduct() {
        if (!deleteTarget || deleteMutation.isPending || submissionLocked.current) return;
        submissionLocked.current = true;
        setNotice(null);
        try {
            await deleteMutation.mutateAsync(deleteTarget.id);
            setDeleteTarget(null);
            setNotice({ kind: "success", message: `محصول «${deleteTarget.name}» حذف شد.` });
        } catch (error) {
            setNotice({ kind: "error", message: getAdminSubmissionError(error) });
        } finally {
            submissionLocked.current = false;
        }
    }

    function openCreate() {
        form.reset(emptyProduct);
        setGalleryImages([]);
        setImageManagerReady(true);
        setUploadingImageKey(undefined);
        setUploadError(undefined);
        createMutation.reset();
        updateMutation.reset();
        setNotice(null);
        setDialog({ kind: "create" });
    }
    function openEdit(product: Product) {
        setGalleryImages([]);
        setImageManagerReady(false);
        setUploadingImageKey(undefined);
        setUploadError(undefined);
        createMutation.reset();
        updateMutation.reset();
        form.reset({ name: product.name, slug: product.slug, description: product.description ?? "", price: product.price, stock: product.stock, categoryId: product.categoryId, status: product.status, isActive: product.isActive });
        setNotice(null);
        setDialog({ kind: "edit", product });
    }
    function closeForm() {
        if (createMutation.isPending || updateMutation.isPending) return;
        setDialog(null);
        form.reset(emptyProduct);
        setGalleryImages([]);
        setImageManagerReady(true);
        setUploadingImageKey(undefined);
        setUploadError(undefined);
    }

    if (products.isPending || categories.isPending) return <LoadingState label="در حال دریافت محصولات و دسته‌بندی‌ها..." />;
    if (products.isError || categories.isError) return <LoadError message="بارگیری اطلاعات مدیریت محصولات ممکن نشد." onRetry={() => { void products.refetch(); void categories.refetch(); }} />;

    const editing = dialog?.kind === "edit";
    const pending = form.formState.isSubmitting || createMutation.isPending || updateMutation.isPending;
    const { register, formState: { errors }, handleSubmit } = form;
    const control = (field: string) => `product-${field}`;
    const selectInvalid = (field: "categoryId" | "status") => Boolean(errors[field]);

    return <div className="space-y-5">
        <section className="flex flex-col gap-4 rounded-2xl border border-slate-200/80 bg-white p-5 dark:border-white/[0.07] dark:bg-[#171923] sm:flex-row sm:items-center sm:justify-between sm:p-6">
            <div className="flex items-start gap-3"><span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-500 dark:bg-rose-500/10"><Package aria-hidden="true" className="size-5" /></span><div><h2 className="text-base font-extrabold">فهرست محصولات</h2><p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{products.data.meta.total.toLocaleString("fa-IR")} محصول در نتایج مدیریت</p></div></div>
            <Button type="button" onClick={openCreate} disabled={!categories.data.data.length} className="h-11 shrink-0 gap-2 rounded-xl bg-rose-500 px-4 font-semibold text-white hover:bg-rose-600"><Plus aria-hidden="true" className="size-4" />افزودن محصول</Button>
        </section>
        {notice ? <NoticeBanner notice={notice} onDismiss={() => setNotice(null)} /> : null}
        {!categories.data.data.length ? <Feedback kind="error">برای ایجاد محصول ابتدا باید دست‌کم یک دسته‌بندی موجود باشد.</Feedback> : null}

        <Card className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-0 ring-0 dark:border-white/[0.07] dark:bg-[#171923]">
            <form onSubmit={event => { event.preventDefault(); setSearch(searchInput.trim()); setPage(1); }} className="grid gap-3 border-b border-slate-100 p-4 dark:border-white/[0.07] sm:grid-cols-2 xl:grid-cols-6">
                <label className="space-y-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400 xl:col-span-2">
                    جست‌وجو
                    <Input value={searchInput} onChange={event => setSearchInput(event.target.value)} maxLength={100} placeholder="نام یا توضیحات محصول" className={adminControlClass()} />
                </label>
                <label className="space-y-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400">
                    وضعیت انتشار
                    <SelectControl value={statusFilter} onChange={event => { setStatusFilter(event.target.value as "" | Product["status"]); setPage(1); }}>
                        <option value="">همه وضعیت‌ها</option><option value="DRAFT">پیش‌نویس</option><option value="PUBLISHED">منتشرشده</option>
                    </SelectControl>
                </label>
                <label className="space-y-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400">
                    فعال بودن
                    <SelectControl value={activeFilter} onChange={event => { setActiveFilter(event.target.value as "" | "true" | "false"); setPage(1); }}>
                        <option value="">فعال و غیرفعال</option><option value="true">فعال</option><option value="false">غیرفعال</option>
                    </SelectControl>
                </label>
                <label className="space-y-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400">
                    مرتب‌سازی
                    <SelectControl value={sort} onChange={event => { setSort(event.target.value as "newest" | "price_asc" | "price_desc"); setPage(1); }}>
                        <option value="newest">جدیدترین</option><option value="price_asc">ارزان‌ترین</option><option value="price_desc">گران‌ترین</option>
                    </SelectControl>
                </label>
                <Button type="submit" className="h-10 self-end rounded-xl bg-rose-500 font-semibold text-white hover:bg-rose-600 sm:col-span-2 xl:col-span-1">جست‌وجو</Button>
            </form>
            {products.data.data.length ? <div className="overflow-x-auto"><table className="w-full min-w-[780px] text-right text-sm"><thead className="bg-slate-50 text-xs text-slate-500 dark:bg-white/[0.025] dark:text-slate-400"><tr><th scope="col" className="px-5 py-4 font-semibold">محصول</th><th scope="col" className="px-5 py-4 font-semibold">قیمت</th><th scope="col" className="px-5 py-4 font-semibold">موجودی</th><th scope="col" className="px-5 py-4 font-semibold">وضعیت</th><th scope="col" className="px-5 py-4 font-semibold">عملیات</th></tr></thead><tbody>{products.data.data.map(product => <tr key={product.id} className="border-t border-slate-100 transition-colors hover:bg-slate-50/70 dark:border-white/[0.06] dark:hover:bg-white/[0.025]"><td className="max-w-[22rem] px-5 py-4"><p className="truncate font-semibold" title={product.name}>{product.name}</p><p dir="ltr" className="mt-1 truncate text-left text-xs text-slate-400" title={product.slug}>{product.slug}</p></td><td className="whitespace-nowrap px-5 py-4 font-semibold tabular-nums">{formatAdminPrice(product.price)}</td><td className="px-5 py-4 tabular-nums">{product.stock.toLocaleString("fa-IR")}</td><td className="px-5 py-4"><StatusBadge status={product.status} active={product.isActive} /></td><td className="px-5 py-4"><div className="flex items-center gap-1.5"><Button type="button" variant="outline" size="icon-lg" title={`ویرایش ${product.name}`} aria-label={`ویرایش ${product.name}`} onClick={() => openEdit(product)} className="rounded-lg"><Pencil aria-hidden="true" /></Button><Button type="button" variant="destructive" size="icon-lg" title={`حذف ${product.name}`} aria-label={`حذف ${product.name}`} disabled={deleteMutation.isPending} onClick={() => { deleteMutation.reset(); setDeleteTarget(product); }} className="rounded-lg"><Trash2 aria-hidden="true" /></Button></div></td></tr>)}</tbody></table></div> : <EmptyState icon={Package} title="محصولی برای نمایش نیست" description="برای این جست‌وجو و فیلترها محصولی در فهرست مدیریت پیدا نشد." />}
            {products.data.meta.totalPages > 1 ? <div className="flex items-center justify-between gap-3 border-t border-slate-100 px-4 py-3 text-sm dark:border-white/[0.07]"><Button type="button" variant="outline" disabled={page <= 1} onClick={() => setPage(current => current - 1)} className="rounded-xl">صفحهٔ قبل</Button><span className="text-slate-500 dark:text-slate-400">صفحه {page.toLocaleString("fa-IR")} از {products.data.meta.totalPages.toLocaleString("fa-IR")}</span><Button type="button" variant="outline" disabled={page >= products.data.meta.totalPages} onClick={() => setPage(current => current + 1)} className="rounded-xl">صفحهٔ بعد</Button></div> : null}
            {deleteMutation.isError && !deleteTarget ? <div className="p-4"><Feedback kind="error">{getAdminSubmissionError(deleteMutation.error)}</Feedback></div> : null}
        </Card>
        <p className="text-xs leading-6 text-slate-500 dark:text-slate-400">فهرست مدیریت شامل پیش‌نویس‌ها و محصولات غیرفعال است؛ فروشگاه عمومی همچنان فقط محصولات منتشرشده و فعال را نمایش می‌دهد. تصاویر هر محصول از همین فرم قابل مدیریت هستند.</p>

        <AdminDialog open={Boolean(dialog)} onOpenChange={open => open ? undefined : closeForm()} title={editing ? "ویرایش محصول" : "افزودن محصول"} description={editing ? `ویرایش مشخصات «${dialog?.kind === "edit" ? dialog.product.name : ""}». تغییرات پس از ذخیره در فهرست اعمال می‌شود.` : "اطلاعات محصول را تکمیل کنید. فیلدهای دارای ستاره الزامی هستند."}>
            <form noValidate onSubmit={event => { void handleSubmit(submitProduct)(event); }} className="space-y-5">
                <div className="grid gap-4 sm:grid-cols-2">
                    <AdminFormField id={control("name")} label="نام محصول *" error={errors.name?.message}><Input id={control("name")} aria-invalid={Boolean(errors.name)} aria-describedby={errors.name ? `${control("name")}-error` : undefined} placeholder="مثلاً هدفون بی‌سیم" autoComplete="off" className={adminControlClass(Boolean(errors.name))} {...register("name")} /></AdminFormField>
                    <AdminFormField id={control("slug")} label="شناسه متنی (slug) *" error={errors.slug?.message}><Input id={control("slug")} aria-invalid={Boolean(errors.slug)} aria-describedby={errors.slug ? `${control("slug")}-error` : undefined} dir="ltr" placeholder="wireless-headphones" autoComplete="off" className={`${adminControlClass(Boolean(errors.slug))} text-left`} {...register("slug")} /></AdminFormField>
                    <AdminFormField id={control("price")} label="قیمت *" error={errors.price?.message}><div className="relative"><Input id={control("price")} aria-invalid={Boolean(errors.price)} aria-describedby={errors.price ? `${control("price")}-error` : undefined} inputMode="decimal" dir="ltr" placeholder="1250000" className={`${adminControlClass(Boolean(errors.price))} pr-3 pl-20 text-left tabular-nums`} {...register("price")} /><span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xs text-slate-500">تومان</span></div></AdminFormField>
                    <AdminFormField id={control("stock")} label="موجودی *" error={errors.stock?.message}><Input id={control("stock")} aria-invalid={Boolean(errors.stock)} aria-describedby={errors.stock ? `${control("stock")}-error` : undefined} type="number" min={0} step={1} placeholder="۰" className={`${adminControlClass(Boolean(errors.stock))} tabular-nums`} {...register("stock", { valueAsNumber: true })} /></AdminFormField>
                    <AdminFormField id={control("categoryId")} label="دسته‌بندی *" error={errors.categoryId?.message}><SelectControl id={control("categoryId")} invalid={selectInvalid("categoryId")} aria-describedby={errors.categoryId ? `${control("categoryId")}-error` : undefined} {...register("categoryId")}><option value="">انتخاب دسته‌بندی</option>{categories.data.data.map(category => <option key={category.id} value={category.id}>{category.name}</option>)}</SelectControl></AdminFormField>
                    <AdminFormField id={control("status")} label="وضعیت انتشار *" error={errors.status?.message}><SelectControl id={control("status")} invalid={selectInvalid("status")} aria-describedby={errors.status ? `${control("status")}-error` : undefined} {...register("status")}><option value="DRAFT">پیش‌نویس</option><option value="PUBLISHED">منتشرشده</option></SelectControl></AdminFormField>
                    <div className="sm:col-span-2"><AdminFormField id={control("description")} label="توضیحات (اختیاری)" error={errors.description?.message}><TextareaControl id={control("description")} aria-invalid={Boolean(errors.description)} aria-describedby={errors.description ? `${control("description")}-error` : undefined} placeholder="توضیح کوتاهی درباره محصول بنویسید" {...register("description")} /></AdminFormField></div>
                    {editing ? <label htmlFor={control("isActive")} className="flex min-h-11 items-center gap-3 rounded-xl border border-slate-200 px-3 text-sm dark:border-white/10"><input id={control("isActive")} type="checkbox" className="size-4 accent-rose-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400" {...register("isActive")} />فعال بودن محصول</label> : null}
                </div>
                <ProductImageManager
                    key={dialog?.kind === "edit" ? `edit-${dialog.product.id}` : "create-product"}
                    productId={dialog?.kind === "edit" ? dialog.product.id : undefined}
                    images={galleryImages}
                    onChange={handleGalleryChange}
                    onReadyChange={handleImageReadyChange}
                    uploadingKey={uploadingImageKey}
                    uploadError={uploadError}
                    uploadingAll={pending && !editing && galleryImages.some(image => image.kind === "new")}
                    disabled={pending}
                />
                {notice?.kind === "error" ? <Feedback kind="error">{notice.message}</Feedback> : null}
                <div className="flex flex-col-reverse gap-2 border-t border-slate-100 pt-4 dark:border-white/[0.07] sm:flex-row sm:justify-end"><Button type="button" variant="outline" disabled={pending} onClick={closeForm} className="h-11 gap-2 rounded-xl px-4"><X aria-hidden="true" className="size-4" />انصراف</Button><Button type="submit" disabled={pending || !imageManagerReady} className="h-11 gap-2 rounded-xl bg-rose-500 px-5 font-semibold text-white hover:bg-rose-600">{pending ? <LoaderCircle aria-hidden="true" className="size-4 animate-spin" /> : <Save aria-hidden="true" className="size-4" />}{pending ? "در حال ذخیره..." : editing ? "ذخیره تغییرات" : "ایجاد محصول"}</Button></div>
            </form>
        </AdminDialog>
        <AdminDialog open={Boolean(deleteTarget)} onOpenChange={open => { if (!open && !deleteMutation.isPending) { setDeleteTarget(null); deleteMutation.reset(); } }} title="تأیید حذف محصول" description="این عملیات قابل بازگشت نیست. پس از تأیید، محصول از فروشگاه حذف خواهد شد." size="sm">
            {deleteTarget ? <div className="space-y-5"><div className="rounded-xl border border-rose-200 bg-rose-50 p-4 dark:border-rose-400/20 dark:bg-rose-500/10"><p className="font-semibold text-rose-900 dark:text-rose-200">{deleteTarget.name}</p><p className="mt-1 text-sm text-rose-800/80 dark:text-rose-200/80">قیمت: {formatAdminPrice(deleteTarget.price)}</p></div>{deleteMutation.isError ? <Feedback kind="error">{getAdminSubmissionError(deleteMutation.error)}</Feedback> : null}<div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end"><Button type="button" variant="outline" disabled={deleteMutation.isPending} onClick={() => { setDeleteTarget(null); deleteMutation.reset(); }} className="h-11 rounded-xl px-4">انصراف</Button><Button type="button" variant="destructive" disabled={deleteMutation.isPending} onClick={() => { void deleteProduct(); }} className="h-11 gap-2 rounded-xl px-4">{deleteMutation.isPending ? <LoaderCircle aria-hidden="true" className="size-4 animate-spin" /> : <Trash2 aria-hidden="true" className="size-4" />}{deleteMutation.isPending ? "در حال حذف..." : "حذف محصول"}</Button></div></div> : null}
        </AdminDialog>
    </div>;
}

export function CategoryManager() {
    const queryClient = useQueryClient();
    const categories = useQuery({ queryKey: ["admin", "categories"], queryFn: async () => (await getBrowserApiClient().get<ApiSchemas["CategoryListResponse"]>("/categories", { query: { page: 1, limit: 100 } })).data });
    const submissionLocked = useRef(false);
    const [dialog, setDialog] = useState<{ kind: "create" } | { kind: "edit"; category: Category } | null>(null);
    const [deleteTarget, setDeleteTarget] = useState<Category | null>(null);
    const [notice, setNotice] = useState<Notice | null>(null);
    const form = useForm<CategoryFormValues>({ resolver: zodResolver(categoryFormSchema), defaultValues: emptyCategory, mode: "onSubmit" });
    const refreshCategories = async () => { await queryClient.invalidateQueries({ queryKey: ["admin", "categories"] }); await queryClient.invalidateQueries({ queryKey: ["admin", "categories", "choices"] }); };
    const createMutation = useMutation({ mutationFn: (body: ApiSchemas["CreateCategoryRequest"]) => getBrowserApiClient().post<ApiSchemas["CategoryResponse"], ApiSchemas["CreateCategoryRequest"]>("/categories", { body }), onSuccess: refreshCategories });
    const updateMutation = useMutation({ mutationFn: ({ id, body }: { id: string; body: ApiSchemas["UpdateCategoryRequest"] }) => getBrowserApiClient().patch<ApiSchemas["CategoryResponse"], ApiSchemas["UpdateCategoryRequest"]>(`/categories/${encodeURIComponent(id)}`, { body }), onSuccess: refreshCategories });
    const removeMutation = useMutation({ mutationFn: (id: string) => getBrowserApiClient().delete(`/categories/${encodeURIComponent(id)}`), onSuccess: refreshCategories });

    async function submitCategory(values: CategoryFormValues) {
        if (submissionLocked.current) return;
        submissionLocked.current = true;
        setNotice(null);
        const body = { name: values.name, slug: values.slug, description: values.description.trim() || null, parentId: values.parentId || null };
        try {
            if (dialog?.kind === "edit") {
                await updateMutation.mutateAsync({ id: dialog.category.id, body });
                setNotice({ kind: "success", message: "دسته‌بندی به‌روزرسانی شد." });
            } else {
                await createMutation.mutateAsync(body);
                setNotice({ kind: "success", message: "دسته‌بندی ایجاد شد." });
            }
            setDialog(null);
            form.reset(emptyCategory);
        } catch (error) {
            const hasFieldErrors = applyApiFieldErrors(error, form.setError);
            setNotice(hasFieldErrors ? null : { kind: "error", message: getAdminSubmissionError(error) });
        } finally {
            submissionLocked.current = false;
        }
    }

    async function deleteCategory() {
        if (!deleteTarget || removeMutation.isPending || submissionLocked.current) return;
        submissionLocked.current = true;
        setNotice(null);
        try {
            await removeMutation.mutateAsync(deleteTarget.id);
            setDeleteTarget(null);
            setNotice({ kind: "success", message: `دسته‌بندی «${deleteTarget.name}» حذف شد.` });
        } catch (error) {
            setNotice({ kind: "error", message: getAdminSubmissionError(error) });
        } finally {
            submissionLocked.current = false;
        }
    }

    function openCreate() {
        form.reset(emptyCategory);
        createMutation.reset();
        updateMutation.reset();
        setNotice(null);
        setDialog({ kind: "create" });
    }
    function openEdit(category: Category) {
        createMutation.reset();
        updateMutation.reset();
        form.reset({ name: category.name, slug: category.slug, description: category.description ?? "", parentId: category.parentId ?? "" });
        setNotice(null);
        setDialog({ kind: "edit", category });
    }
    function closeForm() {
        if (createMutation.isPending || updateMutation.isPending) return;
        setDialog(null);
        form.reset(emptyCategory);
    }

    if (categories.isPending) return <LoadingState label="در حال دریافت دسته‌بندی‌ها..." />;
    if (categories.isError) return <LoadError message="دریافت دسته‌بندی‌ها ناموفق بود." onRetry={() => void categories.refetch()} />;

    const editing = dialog?.kind === "edit";
    const { register, formState: { errors, isSubmitting }, handleSubmit } = form;
    const pending = isSubmitting || createMutation.isPending || updateMutation.isPending;

    return <div className="space-y-5">
        <section className="flex flex-col gap-4 rounded-2xl border border-slate-200/80 bg-white p-5 dark:border-white/[0.07] dark:bg-[#171923] sm:flex-row sm:items-center sm:justify-between sm:p-6">
            <div className="flex items-start gap-3"><span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-500 dark:bg-rose-500/10"><Tags aria-hidden="true" className="size-5" /></span><div><h2 className="text-base font-extrabold">فهرست دسته‌بندی‌ها</h2><p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{categories.data.data.length.toLocaleString("fa-IR")} دسته‌بندی در نتایج API</p></div></div>
            <Button type="button" onClick={openCreate} className="h-11 shrink-0 gap-2 rounded-xl bg-rose-500 px-4 font-semibold text-white hover:bg-rose-600"><Plus aria-hidden="true" className="size-4" />افزودن دسته‌بندی</Button>
        </section>
        {notice ? <NoticeBanner notice={notice} onDismiss={() => setNotice(null)} /> : null}

        <Card className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-0 ring-0 dark:border-white/[0.07] dark:bg-[#171923]">
            {categories.data.data.length ? <div className="overflow-x-auto"><table className="w-full min-w-[720px] text-right text-sm"><thead className="bg-slate-50 text-xs text-slate-500 dark:bg-white/[0.025] dark:text-slate-400"><tr><th scope="col" className="px-5 py-4 font-semibold">نام دسته‌بندی</th><th scope="col" className="px-5 py-4 font-semibold">شناسه متنی</th><th scope="col" className="px-5 py-4 font-semibold">دسته‌بندی والد</th><th scope="col" className="px-5 py-4 font-semibold">شناسه</th><th scope="col" className="px-5 py-4 font-semibold">عملیات</th></tr></thead><tbody>{categories.data.data.map(category => { const parent = categories.data.data.find(item => item.id === category.parentId); return <tr key={category.id} className="border-t border-slate-100 transition-colors hover:bg-slate-50/70 dark:border-white/[0.06] dark:hover:bg-white/[0.025]"><td className="max-w-[16rem] px-5 py-4"><p className="truncate font-semibold" title={category.name}>{category.name}</p>{category.description ? <p className="mt-1 truncate text-xs text-slate-500" title={category.description}>{category.description}</p> : null}</td><td dir="ltr" className="max-w-[13rem] truncate px-5 py-4 text-left text-slate-600 dark:text-slate-300" title={category.slug}>{category.slug}</td><td className="px-5 py-4">{parent ? <span className="inline-block max-w-40 truncate align-bottom" title={parent.name}>{parent.name}</span> : category.parentId ? <span className="text-slate-500" title={category.parentId}>والد خارج از این صفحه</span> : <span className="text-slate-400">بدون والد</span>}</td><td dir="ltr" className="max-w-[12rem] truncate px-5 py-4 text-left text-xs text-slate-400" title={category.id}>{category.id}</td><td className="px-5 py-4"><div className="flex items-center gap-1.5"><Button type="button" variant="outline" size="icon-lg" title={`ویرایش ${category.name}`} aria-label={`ویرایش ${category.name}`} onClick={() => openEdit(category)} className="rounded-lg"><Pencil aria-hidden="true" /></Button><Button type="button" variant="destructive" size="icon-lg" title={`حذف ${category.name}`} aria-label={`حذف ${category.name}`} disabled={removeMutation.isPending} onClick={() => { removeMutation.reset(); setDeleteTarget(category); }} className="rounded-lg"><Trash2 aria-hidden="true" /></Button></div></td></tr>; })}</tbody></table></div> : <EmptyState icon={Tags} title="هنوز دسته‌بندی‌ای ثبت نشده است" description="برای سامان‌دهی محصولات، اولین دسته‌بندی فروشگاه را ایجاد کنید." />}
        </Card>
        <p className="text-xs leading-6 text-slate-500 dark:text-slate-400">API اطلاعات نام، شناسه متنی، توضیحات و والد را ارائه می‌کند؛ وضعیت جداگانه‌ای برای دسته‌بندی تعریف نشده است. حذف دسته‌بندی‌های دارای وابستگی ممکن است توسط API رد شود.</p>

        <AdminDialog open={Boolean(dialog)} onOpenChange={open => open ? undefined : closeForm()} title={editing ? "ویرایش دسته‌بندی" : "افزودن دسته‌بندی"} description={editing ? "مشخصات دسته‌بندی را به‌روزرسانی کنید." : "نام، شناسه متنی و در صورت نیاز دسته‌بندی والد را مشخص کنید."}>
            <form noValidate onSubmit={event => { void handleSubmit(submitCategory)(event); }} className="space-y-5">
                <div className="grid gap-4 sm:grid-cols-2">
                    <AdminFormField id="category-name" label="نام دسته‌بندی *" error={errors.name?.message}><Input id="category-name" aria-invalid={Boolean(errors.name)} aria-describedby={errors.name ? "category-name-error" : undefined} placeholder="مثلاً لوازم جانبی" className={adminControlClass(Boolean(errors.name))} {...register("name")} /></AdminFormField>
                    <AdminFormField id="category-slug" label="شناسه متنی (slug) *" error={errors.slug?.message}><Input id="category-slug" aria-invalid={Boolean(errors.slug)} aria-describedby={errors.slug ? "category-slug-error" : undefined} dir="ltr" placeholder="accessories" className={`${adminControlClass(Boolean(errors.slug))} text-left`} {...register("slug")} /></AdminFormField>
                    <div className="sm:col-span-2"><AdminFormField id="category-parent" label="دسته‌بندی والد (اختیاری)" error={errors.parentId?.message}><SelectControl id="category-parent" invalid={Boolean(errors.parentId)} aria-describedby={errors.parentId ? "category-parent-error" : undefined} {...register("parentId")}><option value="">بدون والد</option>{categories.data.data.filter(category => category.id !== (dialog?.kind === "edit" ? dialog.category.id : null)).map(category => <option key={category.id} value={category.id}>{category.name}</option>)}</SelectControl></AdminFormField></div>
                    <div className="sm:col-span-2"><AdminFormField id="category-description" label="توضیحات (اختیاری)" error={errors.description?.message}><TextareaControl id="category-description" aria-invalid={Boolean(errors.description)} aria-describedby={errors.description ? "category-description-error" : undefined} placeholder="توضیح کوتاهی درباره این دسته‌بندی" {...register("description")} /></AdminFormField></div>
                </div>
                {notice?.kind === "error" ? <Feedback kind="error">{notice.message}</Feedback> : null}
                <div className="flex flex-col-reverse gap-2 border-t border-slate-100 pt-4 dark:border-white/[0.07] sm:flex-row sm:justify-end"><Button type="button" variant="outline" disabled={pending} onClick={closeForm} className="h-11 gap-2 rounded-xl px-4"><X aria-hidden="true" className="size-4" />انصراف</Button><Button type="submit" disabled={pending} className="h-11 gap-2 rounded-xl bg-rose-500 px-5 font-semibold text-white hover:bg-rose-600">{pending ? <LoaderCircle aria-hidden="true" className="size-4 animate-spin" /> : <Save aria-hidden="true" className="size-4" />}{pending ? "در حال ذخیره..." : editing ? "ذخیره تغییرات" : "ایجاد دسته‌بندی"}</Button></div>
            </form>
        </AdminDialog>
        <AdminDialog open={Boolean(deleteTarget)} onOpenChange={open => { if (!open && !removeMutation.isPending) { setDeleteTarget(null); removeMutation.reset(); } }} title="تأیید حذف دسته‌بندی" description="حذف دائمی است و ممکن است برای دسته‌بندی‌های دارای محصول یا زیرشاخه توسط API رد شود." size="sm">
            {deleteTarget ? <div className="space-y-5"><div className="rounded-xl border border-rose-200 bg-rose-50 p-4 dark:border-rose-400/20 dark:bg-rose-500/10"><p className="font-semibold text-rose-900 dark:text-rose-200">{deleteTarget.name}</p><p dir="ltr" className="mt-1 text-left text-sm text-rose-800/80 dark:text-rose-200/80">{deleteTarget.slug}</p></div>{removeMutation.isError ? <Feedback kind="error">{getAdminSubmissionError(removeMutation.error)}</Feedback> : null}<div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end"><Button type="button" variant="outline" disabled={removeMutation.isPending} onClick={() => { setDeleteTarget(null); removeMutation.reset(); }} className="h-11 rounded-xl px-4">انصراف</Button><Button type="button" variant="destructive" disabled={removeMutation.isPending} onClick={() => { void deleteCategory(); }} className="h-11 gap-2 rounded-xl px-4">{removeMutation.isPending ? <LoaderCircle aria-hidden="true" className="size-4 animate-spin" /> : <Trash2 aria-hidden="true" className="size-4" />}{removeMutation.isPending ? "در حال حذف..." : "حذف دسته‌بندی"}</Button></div></div> : null}
        </AdminDialog>
    </div>;
}
