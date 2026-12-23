"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { X } from "lucide-react";

export function AdminDialog({
    open,
    onOpenChange,
    title,
    description,
    children,
    size = "md",
}: {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    title: string;
    description?: string;
    children: ReactNode;
    size?: "md" | "sm";
}) {
    const dialogRef = useRef<HTMLDialogElement>(null);
    const titleId = `${title.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "-")}-dialog-title`;
    const descriptionId = `${titleId}-description`;

    useEffect(() => {
        const dialog = dialogRef.current;
        if (!dialog) return;
        if (open && !dialog.open) dialog.showModal();
        if (!open && dialog.open) dialog.close();
    }, [open]);

    return (
        <dialog
            ref={dialogRef}
            aria-labelledby={titleId}
            aria-describedby={description ? descriptionId : undefined}
            onCancel={event => {
                event.preventDefault();
                onOpenChange(false);
            }}
            onClose={() => onOpenChange(false)}
            onClick={event => {
                if (event.target === event.currentTarget) onOpenChange(false);
            }}
            className={`m-auto max-h-[calc(100dvh-1.5rem)] w-[calc(100%-1.5rem)] overflow-hidden rounded-2xl border border-slate-200 bg-white p-0 text-slate-900 shadow-2xl backdrop:bg-slate-950/50 dark:border-white/10 dark:bg-[#171923] dark:text-slate-100 sm:max-h-[calc(100dvh-3rem)] sm:w-[calc(100%-3rem)] ${size === "sm" ? "max-w-lg" : "max-w-2xl"}`}
        >
            <div className="flex max-h-[calc(100dvh-1.5rem)] flex-col sm:max-h-[calc(100dvh-3rem)]">
                <header className="flex shrink-0 items-start justify-between gap-4 border-b border-slate-100 px-5 py-4 dark:border-white/[0.07] sm:px-6">
                    <div className="min-w-0">
                        <h2 id={titleId} className="text-lg font-extrabold">{title}</h2>
                        {description ? <p id={descriptionId} className="mt-1 text-sm leading-6 text-slate-500 dark:text-slate-400">{description}</p> : null}
                    </div>
                    <button type="button" onClick={() => onOpenChange(false)} aria-label="بستن پنجره" className="flex size-9 shrink-0 items-center justify-center rounded-xl text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400 dark:hover:bg-white/10 dark:hover:text-white">
                        <X aria-hidden="true" className="size-5" />
                    </button>
                </header>
                <div className="min-h-0 overflow-y-auto p-5 sm:p-6">{children}</div>
            </div>
        </dialog>
    );
}
