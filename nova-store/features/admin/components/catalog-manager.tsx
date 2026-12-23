"use client";

import { useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { AdminFormField, adminControlClass } from "@/features/admin/components/admin-form-field";
import { applyApiFieldErrors, getAdminSubmissionError } from "@/features/admin/form-errors";
import { categoryFormSchema, productFormSchema, type CategoryFormValues, type ProductFormValues } from "@/features/admin/schemas";
import { getBrowserApiClient } from "@/lib/api/browser";
import type { ApiSchemas } from "@/lib/api/types";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";

type Product = ApiSchemas["Product"];
type Category = ApiSchemas["Category"];
const client = getBrowserApiClient;
const emptyProduct: ProductFormValues = { name: "", slug: "", description: "", price: "", stock: 0, categoryId: "", status: "DRAFT", isActive: true };
const emptyCategory: CategoryFormValues = { name: "", slug: "", description: "", parentId: "" };

function Feedback({ kind, children }: { kind: "success" | "error"; children: string }) {
    return <p role={kind === "error" ? "alert" : "status"} className={`rounded-xl px-4 py-3 text-sm ${kind === "error" ? "bg-rose-50 text-rose-700 dark:bg-rose-500/10 dark:text-rose-300" : "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300"}`}>{children}</p>;
}

export function ProductManager() {
    const queryClient = useQueryClient();
    const products = useQuery({ queryKey: ["admin", "products"], queryFn: async () => (await client().get<ApiSchemas["ProductListResponse"]>("/products", { query: { page: 1, limit: 100 } })).data });
    const categories = useQuery({ queryKey: ["admin", "categories", "choices"], queryFn: async () => (await client().get<ApiSchemas["CategoryListResponse"]>("/categories", { query: { page: 1, limit: 100 } })).data });
    const createLocked = useRef(false);
    const updateLocked = useRef(false);
    const [editingId, setEditingId] = useState<string | null>(null);
    const [createFeedback, setCreateFeedback] = useState<{ kind: "success" | "error"; message: string } | null>(null);
    const [editFeedback, setEditFeedback] = useState<{ kind: "success" | "error"; message: string } | null>(null);
    const createForm = useForm<ProductFormValues>({ resolver: zodResolver(productFormSchema), defaultValues: emptyProduct, mode: "onSubmit" });
    const editForm = useForm<ProductFormValues>({ resolver: zodResolver(productFormSchema), defaultValues: emptyProduct, mode: "onSubmit" });
    const refreshProducts = () => queryClient.invalidateQueries({ queryKey: ["admin", "products"] });
    const createMutation = useMutation({ mutationFn: async (values: ProductFormValues) => client().post<ApiSchemas["ProductResponse"], ApiSchemas["CreateProductRequest"]>("/products", { body: { name: values.name, slug: values.slug, ...(values.description ? { description: values.description } : {}), price: values.price, stock: values.stock, categoryId: values.categoryId, status: values.status, isActive: values.isActive } }), onSuccess: refreshProducts });
    const updateMutation = useMutation({ mutationFn: async ({ id, values }: { id: string; values: ProductFormValues }) => client().patch<ApiSchemas["ProductResponse"], ApiSchemas["UpdateProductRequest"]>(`/products/${encodeURIComponent(id)}`, { body: { name: values.name, slug: values.slug, description: values.description, price: values.price, stock: values.stock, categoryId: values.categoryId, status: values.status, isActive: values.isActive } }), onSuccess: refreshProducts });
    const deleteMutation = useMutation({ mutationFn: (id: string) => client().delete(`/products/${encodeURIComponent(id)}`), onSuccess: refreshProducts });

    async function createProduct(values: ProductFormValues) {
        if (createLocked.current) return;
        createLocked.current = true;
        setCreateFeedback(null);
        try {
            await createMutation.mutateAsync(values);
            createForm.reset(emptyProduct);
            setCreateFeedback({ kind: "success", message: "محصول ایجاد شد." });
        } catch (error) {
            const hasFieldErrors = applyApiFieldErrors(error, createForm.setError);
            setCreateFeedback(hasFieldErrors ? null : { kind: "error", message: getAdminSubmissionError(error) });
        } finally {
            createLocked.current = false;
        }
    }
    async function updateProduct(values: ProductFormValues) {
        if (!editingId || updateLocked.current) return;
        updateLocked.current = true;
        setEditFeedback(null);
        try {
            await updateMutation.mutateAsync({ id: editingId, values });
            setEditingId(null);
            editForm.reset(emptyProduct);
            setEditFeedback({ kind: "success", message: "تغییرات محصول ذخیره شد." });
        } catch (error) {
            const hasFieldErrors = applyApiFieldErrors(error, editForm.setError);
            setEditFeedback(hasFieldErrors ? null : { kind: "error", message: getAdminSubmissionError(error) });
        } finally {
            updateLocked.current = false;
        }
    }

    if (products.isPending || categories.isPending) return <p role="status" className="rounded-2xl border border-slate-200/80 bg-white p-5 text-sm dark:border-white/[0.07] dark:bg-[#171923]">در حال دریافت محصولات و دسته‌بندی‌ها...</p>;
    if (products.isError || categories.isError) return <Feedback kind="error">بارگیری اطلاعات مدیریت محصولات ممکن نشد. تازه‌سازی کنید یا دوباره وارد شوید.</Feedback>;

    const renderProductFields = (form: typeof createForm, prefix: "create" | "edit") => {
        const { register, formState: { errors } } = form;
        const id = (name: string) => `${prefix}-product-${name}`;
        return <div className="grid gap-4 sm:grid-cols-2">
            <AdminFormField id={id("name")} label="نام محصول" error={errors.name?.message}><Input id={id("name")} aria-invalid={Boolean(errors.name)} aria-describedby={errors.name ? `${id("name")}-error` : undefined} autoComplete="off" className={adminControlClass(Boolean(errors.name))} {...register("name")} /></AdminFormField>
            <AdminFormField id={id("slug")} label="شناسه متنی (slug)" error={errors.slug?.message}><Input id={id("slug")} aria-invalid={Boolean(errors.slug)} aria-describedby={errors.slug ? `${id("slug")}-error` : undefined} dir="ltr" autoComplete="off" className={`${adminControlClass(Boolean(errors.slug))} text-left`} {...register("slug")} /></AdminFormField>
            <AdminFormField id={id("price")} label="قیمت" error={errors.price?.message}><Input id={id("price")} aria-invalid={Boolean(errors.price)} aria-describedby={errors.price ? `${id("price")}-error` : undefined} inputMode="decimal" dir="ltr" className={`${adminControlClass(Boolean(errors.price))} text-left`} {...register("price")} /></AdminFormField>
            <AdminFormField id={id("stock")} label="موجودی" error={errors.stock?.message}><Input id={id("stock")} aria-invalid={Boolean(errors.stock)} aria-describedby={errors.stock ? `${id("stock")}-error` : undefined} type="number" min={0} step={1} className={adminControlClass(Boolean(errors.stock))} {...register("stock", { valueAsNumber: true })} /></AdminFormField>
            <AdminFormField id={id("categoryId")} label="دسته‌بندی" error={errors.categoryId?.message}><select id={id("categoryId")} aria-invalid={Boolean(errors.categoryId)} aria-describedby={errors.categoryId ? `${id("categoryId")}-error` : undefined} className={adminControlClass(Boolean(errors.categoryId))} {...register("categoryId")}><option value="">انتخاب دسته‌بندی</option>{categories.data.data.map(category => <option key={category.id} value={category.id}>{category.name}</option>)}</select></AdminFormField>
            <AdminFormField id={id("status")} label="وضعیت انتشار" error={errors.status?.message}><select id={id("status")} aria-invalid={Boolean(errors.status)} aria-describedby={errors.status ? `${id("status")}-error` : undefined} className={adminControlClass(Boolean(errors.status))} {...register("status")}><option value="DRAFT">پیش‌نویس</option><option value="PUBLISHED">منتشرشده</option></select></AdminFormField>
            <AdminFormField id={id("description")} label="توضیحات (اختیاری)" error={errors.description?.message}><textarea id={id("description")} aria-invalid={Boolean(errors.description)} aria-describedby={errors.description ? `${id("description")}-error` : undefined} rows={3} className={`w-full rounded-xl border bg-white p-3 text-sm outline-none focus:border-rose-400 focus:ring-2 focus:ring-rose-100 dark:bg-[#11131b] ${errors.description ? "border-rose-400" : "border-slate-200 dark:border-white/10"}`} {...register("description")} /></AdminFormField>
            {prefix === "edit" ? <label htmlFor={id("isActive")} className="flex min-h-11 items-center gap-3 self-end rounded-xl border border-slate-200 px-3 text-sm dark:border-white/10"><input id={id("isActive")} type="checkbox" className="size-4 accent-rose-500" {...register("isActive")} /> فعال بودن محصول</label> : null}
        </div>;
    };

    return <div className="space-y-5">
        <Card className="rounded-2xl border border-slate-200/80 bg-white p-5 ring-0 dark:border-white/[0.07] dark:bg-[#171923]">
            <CardHeader className="mb-4 p-0"><CardTitle className="text-lg font-extrabold">افزودن محصول</CardTitle></CardHeader>
            <CardContent className="p-0"><form noValidate onSubmit={(event) => { void createForm.handleSubmit(createProduct)(event); }} className="space-y-4">{renderProductFields(createForm, "create")}{createFeedback ? <Feedback kind={createFeedback.kind}>{createFeedback.message}</Feedback> : null}<Button type="submit" disabled={createForm.formState.isSubmitting || createMutation.isPending || !categories.data.data.length} className="h-10 rounded-xl bg-rose-500 px-5 text-sm font-semibold text-white hover:bg-rose-600">{createForm.formState.isSubmitting ? "در حال ایجاد..." : "ایجاد محصول"}</Button></form></CardContent>
        </Card>

        {editingId ? <Card className="rounded-2xl border border-rose-200 bg-white p-5 ring-0 dark:border-rose-400/20 dark:bg-[#171923]"><CardHeader className="mb-4 p-0"><CardTitle className="text-lg font-extrabold">ویرایش محصول</CardTitle></CardHeader><CardContent className="p-0"><form noValidate onSubmit={(event) => { void editForm.handleSubmit(updateProduct)(event); }} className="space-y-4">{renderProductFields(editForm, "edit")}{editFeedback ? <Feedback kind={editFeedback.kind}>{editFeedback.message}</Feedback> : null}<div className="flex flex-wrap gap-2"><Button type="submit" disabled={editForm.formState.isSubmitting || updateMutation.isPending} className="h-10 rounded-xl bg-rose-500 px-5 text-sm font-semibold text-white hover:bg-rose-600">{editForm.formState.isSubmitting ? "در حال ذخیره..." : "ذخیره تغییرات"}</Button><Button type="button" variant="outline" onClick={() => { setEditingId(null); editForm.reset(emptyProduct); setEditFeedback(null); }} className="h-10 rounded-xl px-5">انصراف</Button></div></form></CardContent></Card> : null}

        <Card className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-0 ring-0 dark:border-white/[0.07] dark:bg-[#171923]"><div className="overflow-x-auto"><table className="w-full min-w-[760px] text-right text-sm"><thead className="bg-slate-50 text-slate-500 dark:bg-white/[0.025]"><tr><th scope="col" className="p-4 font-semibold">محصول</th><th scope="col" className="p-4 font-semibold">قیمت</th><th scope="col" className="p-4 font-semibold">موجودی</th><th scope="col" className="p-4 font-semibold">وضعیت</th><th scope="col" className="p-4 font-semibold">عملیات</th></tr></thead><tbody>{products.data.data.map((product: Product) => <tr key={product.id} className="border-t border-slate-100 dark:border-white/[0.06]"><td className="p-4"><strong>{product.name}</strong><div className="mt-1 text-xs text-slate-400" dir="ltr">{product.id}</div></td><td className="p-4" dir="ltr">{product.price}</td><td className="p-4">{product.stock}</td><td className="p-4">{product.status}{!product.isActive ? " · غیرفعال" : ""}</td><td className="p-4"><div className="flex gap-2"><Button type="button" variant="outline" size="sm" onClick={() => { setEditingId(product.id); editForm.reset({ name: product.name, slug: product.slug, description: product.description ?? "", price: product.price, stock: product.stock, categoryId: product.categoryId, status: product.status, isActive: product.isActive }); setEditFeedback(null); }} className="rounded-lg">ویرایش</Button><Button type="button" variant="destructive" size="sm" disabled={deleteMutation.isPending} onClick={() => { if (window.confirm(`حذف ${product.name}؟`)) deleteMutation.mutate(product.id); }} className="rounded-lg">حذف</Button></div></td></tr>)}</tbody></table></div>{!products.data.data.length ? <p className="p-8 text-center text-sm text-slate-500">محصول منتشرشده و فعال برای نمایش نیست؛ API مدیریتی فهرست پیش‌نویس‌ها را ارائه نمی‌کند.</p> : null}{deleteMutation.isError ? <div className="p-4"><Feedback kind="error">{getAdminSubmissionError(deleteMutation.error)}</Feedback></div> : null}{deleteMutation.isSuccess ? <div className="p-4"><Feedback kind="success">محصول حذف شد.</Feedback></div> : null}</Card>
        <p className="text-xs leading-6 text-slate-500">فهرست از API عمومی products است و فقط منتشرشده/فعال را برمی‌گرداند؛ endpoint جداگانه‌ای برای مدیریت پیش‌نویس‌ها/غیرفعال‌ها وجود ندارد. تصویر محصول و بارگذاری فایل نیز در API پشتیبانی نمی‌شود.</p>
    </div>;
}

export function CategoryManager() {
    const queryClient = useQueryClient();
    const categories = useQuery({ queryKey: ["admin", "categories"], queryFn: async () => (await client().get<ApiSchemas["CategoryListResponse"]>("/categories", { query: { page: 1, limit: 100 } })).data });
    const submissionLocked = useRef(false);
    const [editing, setEditing] = useState<Category | null>(null);
    const [feedback, setFeedback] = useState<{ kind: "success" | "error"; message: string } | null>(null);
    const form = useForm<CategoryFormValues>({ resolver: zodResolver(categoryFormSchema), defaultValues: emptyCategory, mode: "onSubmit" });
    const refreshCategories = async () => { await queryClient.invalidateQueries({ queryKey: ["admin", "categories"] }); await queryClient.invalidateQueries({ queryKey: ["admin", "categories", "choices"] }); };
    const createMutation = useMutation({ mutationFn: (body: ApiSchemas["CreateCategoryRequest"]) => client().post<ApiSchemas["CategoryResponse"], ApiSchemas["CreateCategoryRequest"]>("/categories", { body }), onSuccess: refreshCategories });
    const updateMutation = useMutation({ mutationFn: ({ id, body }: { id: string; body: ApiSchemas["UpdateCategoryRequest"] }) => client().patch<ApiSchemas["CategoryResponse"], ApiSchemas["UpdateCategoryRequest"]>(`/categories/${encodeURIComponent(id)}`, { body }), onSuccess: refreshCategories });
    const removeMutation = useMutation({ mutationFn: (id: string) => client().delete(`/categories/${encodeURIComponent(id)}`), onSuccess: refreshCategories });

    async function submitCategory(values: CategoryFormValues) {
        if (submissionLocked.current) return;
        submissionLocked.current = true;
        setFeedback(null);
        const description = values.description.trim() || null;
        const body = { name: values.name, slug: values.slug, description, parentId: values.parentId || null };
        try {
            if (editing) {
                await updateMutation.mutateAsync({ id: editing.id, body });
                setFeedback({ kind: "success", message: "دسته‌بندی به‌روزرسانی شد." });
            } else {
                await createMutation.mutateAsync(body);
                setFeedback({ kind: "success", message: "دسته‌بندی ایجاد شد." });
            }
            setEditing(null);
            form.reset(emptyCategory);
        } catch (error) {
            const hasFieldErrors = applyApiFieldErrors(error, form.setError);
            setFeedback(hasFieldErrors ? null : { kind: "error", message: getAdminSubmissionError(error) });
        } finally {
            submissionLocked.current = false;
        }
    }
    function beginEdit(category: Category) {
        setEditing(category);
        setFeedback(null);
        form.reset({ name: category.name, slug: category.slug, description: category.description ?? "", parentId: category.parentId ?? "" });
    }

    if (categories.isPending) return <p role="status" className="rounded-2xl border border-slate-200/80 bg-white p-5 text-sm dark:border-white/[0.07] dark:bg-[#171923]">در حال دریافت دسته‌بندی‌ها...</p>;
    if (categories.isError) return <Feedback kind="error">دریافت دسته‌بندی‌ها ناموفق بود. دوباره تلاش کنید.</Feedback>;
    const { register, formState: { errors, isSubmitting }, handleSubmit } = form;
    const fieldClass = (invalid: boolean) => adminControlClass(invalid);
    const pending = isSubmitting || createMutation.isPending || updateMutation.isPending;

    return <div className="space-y-5">
        <Card className="rounded-2xl border border-slate-200/80 bg-white p-5 ring-0 dark:border-white/[0.07] dark:bg-[#171923]"><CardHeader className="mb-4 p-0"><CardTitle className="text-lg font-extrabold">{editing ? "ویرایش دسته‌بندی" : "افزودن دسته‌بندی"}</CardTitle></CardHeader><CardContent className="p-0"><form noValidate onSubmit={(event) => { void handleSubmit(submitCategory)(event); }} className="space-y-4"><div className="grid gap-4 sm:grid-cols-2">
            <AdminFormField id="category-name" label="نام دسته‌بندی" error={errors.name?.message}><Input id="category-name" aria-invalid={Boolean(errors.name)} aria-describedby={errors.name ? "category-name-error" : undefined} className={fieldClass(Boolean(errors.name))} {...register("name")} /></AdminFormField>
            <AdminFormField id="category-slug" label="شناسه متنی (slug)" error={errors.slug?.message}><Input id="category-slug" aria-invalid={Boolean(errors.slug)} aria-describedby={errors.slug ? "category-slug-error" : undefined} dir="ltr" className={`${fieldClass(Boolean(errors.slug))} text-left`} {...register("slug")} /></AdminFormField>
            <AdminFormField id="category-parent" label="دسته‌بندی والد (اختیاری)" error={errors.parentId?.message}><select id="category-parent" aria-invalid={Boolean(errors.parentId)} aria-describedby={errors.parentId ? "category-parent-error" : undefined} className={fieldClass(Boolean(errors.parentId))} {...register("parentId")}><option value="">بدون والد</option>{categories.data.data.filter(category => category.id !== editing?.id).map(category => <option key={category.id} value={category.id}>{category.name}</option>)}</select></AdminFormField>
            <AdminFormField id="category-description" label="توضیحات (اختیاری)" error={errors.description?.message}><textarea id="category-description" aria-invalid={Boolean(errors.description)} aria-describedby={errors.description ? "category-description-error" : undefined} rows={3} className={`w-full rounded-xl border bg-white p-3 text-sm outline-none focus:border-rose-400 focus:ring-2 focus:ring-rose-100 dark:bg-[#11131b] ${errors.description ? "border-rose-400" : "border-slate-200 dark:border-white/10"}`} {...register("description")} /></AdminFormField>
        </div>{feedback ? <Feedback kind={feedback.kind}>{feedback.message}</Feedback> : null}{removeMutation.isError ? <Feedback kind="error">{getAdminSubmissionError(removeMutation.error)}</Feedback> : null}<div className="flex flex-wrap gap-2"><Button type="submit" disabled={pending} className="h-10 rounded-xl bg-rose-500 px-5 text-sm font-semibold text-white hover:bg-rose-600">{pending ? "در حال ذخیره..." : editing ? "ذخیره تغییرات" : "ایجاد دسته‌بندی"}</Button>{editing ? <Button type="button" variant="outline" onClick={() => { setEditing(null); form.reset(emptyCategory); setFeedback(null); }} className="h-10 rounded-xl px-5">انصراف</Button> : null}</div></form></CardContent></Card>
        <section aria-label="فهرست دسته‌بندی‌ها" className="grid gap-4 md:grid-cols-2">{categories.data.data.map((category: Category) => <Card key={category.id} className="rounded-2xl border border-slate-200/80 bg-white p-5 ring-0 dark:border-white/[0.07] dark:bg-[#171923]"><CardHeader className="p-0"><CardTitle className="text-base font-bold">{category.name}</CardTitle></CardHeader><CardContent className="space-y-3 p-0"><p className="text-xs text-slate-500" dir="ltr">{category.slug} · {category.id}</p><p className="text-sm leading-6 text-slate-500">{category.description || "توضیحی ثبت نشده است."}</p><p className="text-xs text-slate-500">والد: {category.parentId ? categories.data.data.find(item => item.id === category.parentId)?.name ?? "—" : "ندارد"}</p><div className="flex flex-wrap gap-2"><Button type="button" variant="outline" size="sm" onClick={() => beginEdit(category)} className="rounded-lg">ویرایش</Button><Button type="button" variant="destructive" size="sm" disabled={removeMutation.isPending} onClick={() => { if (window.confirm(`حذف ${category.name}؟`)) removeMutation.mutate(category.id); }} className="rounded-lg">{removeMutation.isPending ? "در حال حذف..." : "حذف دسته‌بندی"}</Button></div></CardContent></Card>)}</section>
        <p className="text-xs leading-6 text-slate-500">ویرایش والد/توضیحات با اعتبارسنجی سمت backend انجام می‌شود؛ چرخه والد و حذف دسته‌بندی‌های دارای وابستگی توسط API رد می‌شود.</p>
    </div>;
}
