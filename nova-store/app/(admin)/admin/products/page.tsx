import { ProductManager } from "@/features/admin/components/catalog-manager";

export default function AdminProductsPage() {
    return <section className="space-y-1"><header className="mb-5"><h2 className="text-lg font-extrabold">مدیریت محصولات</h2><p className="mt-1 text-sm text-slate-500 dark:text-slate-400">ثبت و نگهداری اطلاعات محصول بر اساس فیلدهای API</p></header><ProductManager /></section>;
}
