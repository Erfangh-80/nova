"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { X } from "lucide-react";

export function AddressFormDialog({
    open,
    onClose,
    children,
    title = "ثبت نشانی جدید",
}: {
    open: boolean;
    onClose: () => void;
    children: ReactNode;
    title?: string;
}) {
    const dialogRef = useRef<HTMLDialogElement>(null);
    const titleId = "customer-address-dialog-title";

    useEffect(() => {
        const dialog = dialogRef.current;
        if (!dialog) return;
        if (open && !dialog.open) dialog.showModal();
        if (!open && dialog.open) dialog.close();
    }, [open]);

    return <dialog
        ref={dialogRef}
        aria-labelledby={titleId}
        onCancel={event => { event.preventDefault(); onClose(); }}
        onClick={event => { if (event.target === event.currentTarget) onClose(); }}
        className="m-auto h-dvh max-h-dvh w-full max-w-none overflow-hidden rounded-none border-0 bg-white p-0 text-slate-900 shadow-2xl backdrop:bg-slate-950/50 dark:bg-[#171923] dark:text-slate-100 sm:h-auto sm:max-h-[calc(100dvh-3rem)] sm:w-[calc(100%-3rem)] sm:max-w-3xl sm:rounded-2xl sm:border sm:border-slate-200 sm:dark:border-white/10"
    >
        <div className="flex max-h-dvh flex-col sm:max-h-[calc(100dvh-3rem)]">
            <header className="flex shrink-0 items-center justify-between gap-4 border-b border-slate-100 px-4 py-3 dark:border-white/[0.07] sm:px-6 sm:py-4">
                <h2 id={titleId} className="text-base font-extrabold sm:text-lg">{title}</h2>
                <button type="button" autoFocus onClick={onClose} aria-label="بستن پنجرهٔ نشانی" className="flex size-10 shrink-0 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400 dark:hover:bg-white/10"><X aria-hidden="true" size={20} /></button>
            </header>
            <div className="min-h-0 overflow-y-auto p-4 sm:p-6">{open ? children : null}</div>
        </div>
    </dialog>;
}
