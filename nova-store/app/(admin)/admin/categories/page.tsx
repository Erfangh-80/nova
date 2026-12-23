import { CategoryManager } from "@/features/admin/components/catalog-manager";

export default function AdminCategoriesPage() {
    return <section className="space-y-1"><header className="mb-5"><h2 className="text-lg font-extrabold">مدیریت دسته‌بندی‌ها</h2><p className="mt-1 text-sm text-slate-500 dark:text-slate-400">ایجاد و ویرایش ساختار دسته‌بندی محصولات</p></header><CategoryManager /></section>;
}
