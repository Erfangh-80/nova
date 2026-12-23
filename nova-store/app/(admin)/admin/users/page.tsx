import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function AdminUsersPage() {
    return <Card className="max-w-3xl rounded-2xl border border-slate-200/80 bg-white p-5 ring-0 dark:border-white/[0.07] dark:bg-[#171923] sm:p-6"><CardHeader className="p-0"><CardTitle className="text-lg font-extrabold">مدیریت کاربران در دسترس نیست</CardTitle></CardHeader><CardContent className="p-0"><p className="text-sm leading-7 text-slate-600 dark:text-slate-300">Backend فعلی فقط آمار تجمیعی کاربران را در داشبورد برمی‌گرداند و API برای فهرست، مشاهده جزئیات، فعال/غیرفعال‌سازی یا ویرایش کاربران ندارد. هیچ عملیات مدیریتی شبیه‌سازی نشده است.</p></CardContent></Card>;
}
