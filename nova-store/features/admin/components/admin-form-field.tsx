import type { ReactNode } from "react";

export function AdminFormField({
    id,
    label,
    error,
    children,
}: {
    id: string;
    label: string;
    error?: string;
    children: ReactNode;
}) {
    const errorId = `${id}-error`;
    return (
        <div className="min-w-0 space-y-2">
            <label htmlFor={id} className="block text-sm font-medium text-slate-700 dark:text-slate-200">
                {label}
            </label>
            {children}
            {error ? <p id={errorId} role="alert" className="text-xs leading-5 text-rose-600 dark:text-rose-400">{error}</p> : null}
        </div>
    );
}

export function adminControlClass(invalid = false) {
    return `h-11 w-full rounded-xl border bg-white px-3 text-sm text-slate-900 outline-none transition focus:border-rose-400 focus:ring-2 focus:ring-rose-100 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-[#11131b] dark:text-slate-100 dark:focus:ring-rose-500/10 ${invalid ? "border-rose-400" : "border-slate-200 dark:border-white/10"}`;
}
