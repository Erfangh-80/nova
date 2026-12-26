"use client";

import Image from "next/image";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useId, useRef, useState } from "react";
import { ArrowDown, ArrowUp, ImageOff, ImagePlus, LoaderCircle, Replace, Star, Trash2, UploadCloud, X } from "lucide-react";
import type { ApiSchemas } from "@/lib/api/types";
import { getBrowserApiClient } from "@/lib/api/browser";
import { productImageSrc } from "@/features/products/utils/product-image-url";

const MAX_FILE_BYTES = 8 * 1024 * 1024;
const MAX_IMAGE_WIDTH = 8000;
const MAX_IMAGE_HEIGHT = 8000;
const MAX_IMAGE_PIXELS = 40_000_000;
const MAX_NEW_IMAGES_PER_SAVE = 10;
const SUPPORTED_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

type ServerImage = ApiSchemas["ProductImage"];

type DraftBase = { key: string; altText: string; isPrimary: boolean; deleted: boolean };
export type ProductImageDraft =
    | (DraftBase & { kind: "new"; file: File; uploadRequestId: string })
    | (DraftBase & {
        kind: "existing";
        id: string;
        url: string;
        originalAltText: string;
        originalIsPrimary: boolean;
        replacementFile?: File;
        replacementRequestId?: string;
    });

type Props = {
    productId?: string;
    images: ProductImageDraft[];
    onChange: (images: ProductImageDraft[]) => void;
    onReadyChange?: (ready: boolean) => void;
    uploadingKey?: string;
    uploadingAll?: boolean;
    uploadError?: { key: string; message: string };
    disabled?: boolean;
};

function localKey() {
    return typeof crypto !== "undefined" && "randomUUID" in crypto
        ? crypto.randomUUID()
        : `local-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function useObjectUrl(file: File | undefined) {
    const [created, setCreated] = useState<{ file: File; url: string }>();
    useEffect(() => {
        if (!file) return;
        const url = URL.createObjectURL(file);
        // Mirror the externally-created object URL into render state; cleanup revokes it below.
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setCreated({ file, url });
        return () => URL.revokeObjectURL(url);
    }, [file]);
    return file && created?.file === file ? created.url : undefined;
}

function Preview({ file, url, altText, isPrimary }: { file?: File; url?: string; altText: string; isPrimary: boolean }) {
    const localUrl = useObjectUrl(file);
    const [failedSrc, setFailedSrc] = useState<string>();
    const src = localUrl ?? url;
    if (!src || failedSrc === src) {
        return <div role="img" aria-label={altText || "پیش‌نمایش تصویر در دسترس نیست"} className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-slate-100 text-slate-400 dark:bg-white/[0.04]"><ImageOff aria-hidden="true" className="size-8" /><span className="text-xs">پیش‌نمایش در دسترس نیست</span></div>;
    }
    return <Image src={src} alt={altText || (isPrimary ? "تصویر اصلی محصول" : "تصویر محصول")} fill unoptimized={Boolean(file)} sizes="(max-width: 640px) 90vw, (max-width: 1024px) 45vw, 320px" className="object-contain" onError={() => setFailedSrc(src)} />;
}

async function validateImageFile(file: File): Promise<string | null> {
    if (!SUPPORTED_TYPES.has(file.type)) return "فقط فایل‌های JPEG، PNG و WebP پشتیبانی می‌شوند.";
    if (!file.size || file.size > MAX_FILE_BYTES) return "حجم فایل باید حداکثر ۸ مگابایت باشد.";
    if (typeof createImageBitmap === "function") {
        try {
            const bitmap = await createImageBitmap(file);
            const valid = bitmap.width <= MAX_IMAGE_WIDTH && bitmap.height <= MAX_IMAGE_HEIGHT && bitmap.width * bitmap.height <= MAX_IMAGE_PIXELS;
            bitmap.close();
            if (!valid) return "ابعاد تصویر نباید از ۸۰۰۰×۸۰۰۰ یا ۴۰ مگاپیکسل بیشتر باشد.";
        } catch {
            return "این فایل تصویر قابل‌خواندن نیست.";
        }
    }
    return null;
}

function serverDraft(image: ServerImage): ProductImageDraft {
    return {
        kind: "existing",
        key: image.id,
        id: image.id,
        url: image.url,
        altText: image.altText ?? "",
        originalAltText: image.altText ?? "",
        isPrimary: image.isPrimary,
        originalIsPrimary: image.isPrimary,
        deleted: false,
    };
}

export function ProductImageManager({ productId, images, onChange, onReadyChange, uploadingKey, uploadingAll = false, uploadError, disabled = false }: Props) {
    const inputId = useId();
    const [fileErrors, setFileErrors] = useState<Array<{ id: string; name: string; message: string }>>([]);
    const [dragActive, setDragActive] = useState(false);
    const loadedProductId = useRef<string | undefined>(undefined);
    const draggedKey = useRef<string | undefined>(undefined);
    const existingImagesQuery = useQueryImages(productId);

    useEffect(() => {
        if (!productId) {
            loadedProductId.current = undefined;
            return;
        }
        if (existingImagesQuery.isError) return;
        if (!existingImagesQuery.data || loadedProductId.current === productId) return;
        loadedProductId.current = productId;
        const loaded = existingImagesQuery.data.map(serverDraft);
        if (loaded.length && !loaded.some(image => image.isPrimary)) loaded[0] = { ...loaded[0]!, isPrimary: true };
        onChange(loaded);
        onReadyChange?.(true);
    }, [existingImagesQuery.data, existingImagesQuery.isError, onChange, onReadyChange, productId]);

    useEffect(() => {
        onReadyChange?.(!productId || (!existingImagesQuery.isPending && !existingImagesQuery.isError && loadedProductId.current === productId));
    }, [existingImagesQuery.isError, existingImagesQuery.isPending, onReadyChange, productId]);

    async function addFiles(fileList: FileList | File[]) {
        if (disabled) return;
        const candidates = Array.from(fileList);
        const currentNewCount = images.filter(image => image.kind === "new" || (image.kind === "existing" && image.replacementFile)).length;
        const accepted: ProductImageDraft[] = [];
        const errors: Array<{ id: string; name: string; message: string }> = [];
        for (const file of candidates) {
            const problem = await validateImageFile(file);
            if (problem) {
                errors.push({ id: localKey(), name: file.name, message: problem });
            } else if (currentNewCount + accepted.length >= MAX_NEW_IMAGES_PER_SAVE) {
                errors.push({ id: localKey(), name: file.name, message: "در هر بار ذخیره حداکثر ۱۰ تصویر جدید یا جایگزین قابل بارگذاری است." });
            } else {
                accepted.push({ kind: "new", key: localKey(), file, uploadRequestId: crypto.randomUUID(), altText: "", isPrimary: images.filter(image => !image.deleted).length === 0 && accepted.length === 0, deleted: false });
            }
        }
        setFileErrors(previous => [...previous, ...errors]);
        if (accepted.length) {
            const next = [...images.filter(image => !image.deleted), ...accepted];
            if (!next.some(image => image.isPrimary)) next[0] = { ...next[0]!, isPrimary: true };
            onChange([...next, ...images.filter(image => image.deleted)]);
        }
    }

    function updateItem(key: string, patch: Partial<ProductImageDraft>) {
        onChange(images.map(image => image.key === key ? { ...image, ...patch } as ProductImageDraft : image));
    }

    function removeItem(item: ProductImageDraft) {
        if (disabled) return;
        if (item.kind === "new") {
            const remaining = images.filter(image => image.key !== item.key);
            if (item.isPrimary && remaining.some(image => !image.deleted)) {
                const first = remaining.findIndex(image => !image.deleted);
                remaining[first] = { ...remaining[first]!, isPrimary: true };
            }
            onChange(remaining);
            return;
        }
        const next = images.map(image => image.key === item.key ? { ...image, deleted: true, isPrimary: false } : image);
        if (item.isPrimary) {
            const first = next.findIndex(image => !image.deleted);
            if (first >= 0) next[first] = { ...next[first]!, isPrimary: true };
        }
        onChange(next);
    }

    function restoreItem(item: ProductImageDraft) {
        const next = images.map(image => image.key === item.key ? { ...image, deleted: false } : image);
        if (!next.some(image => !image.deleted && image.isPrimary)) {
            const restored = next.findIndex(image => image.key === item.key);
            if (restored >= 0) next[restored] = { ...next[restored]!, isPrimary: true };
        }
        onChange(next);
    }

    async function replaceItem(key: string, file: File) {
        const problem = await validateImageFile(file);
        if (problem) {
            setFileErrors(previous => [...previous, { id: localKey(), name: file.name, message: problem }]);
            return;
        }
        updateItem(key, { replacementFile: file, replacementRequestId: crypto.randomUUID() });
    }

    function setPrimary(key: string) {
        if (disabled) return;
        onChange(images.map(image => ({ ...image, isPrimary: !image.deleted && image.key === key })));
    }

    function moveItem(key: string, offset: -1 | 1) {
        const active = images.filter(image => !image.deleted);
        const index = active.findIndex(image => image.key === key);
        const target = index + offset;
        if (index < 0 || target < 0 || target >= active.length) return;
        [active[index], active[target]] = [active[target]!, active[index]!];
        onChange([...active, ...images.filter(image => image.deleted)]);
    }

    function dropOn(key: string) {
        const dragged = draggedKey.current;
        draggedKey.current = undefined;
        if (!dragged || dragged === key) return;
        const active = images.filter(image => !image.deleted);
        const from = active.findIndex(image => image.key === dragged);
        const to = active.findIndex(image => image.key === key);
        if (from < 0 || to < 0) return;
        const [item] = active.splice(from, 1);
        if (item) active.splice(to, 0, item);
        onChange([...active, ...images.filter(image => image.deleted)]);
    }

    const activeImages = images.filter(image => !image.deleted);
    const primaryImage = activeImages.find(image => image.isPrimary) ?? activeImages[0];
    const loadingExisting = Boolean(productId && !existingImagesQuery.isError && existingImagesQuery.isPending);
    const hasQueryError = Boolean(productId && existingImagesQuery.isError);

    return <section aria-labelledby={`${inputId}-title`} className="space-y-4 rounded-2xl border border-slate-200 bg-slate-50/70 p-4 dark:border-white/10 dark:bg-white/[0.025] sm:p-5">
        <div className="flex items-start gap-3"><span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-500 dark:bg-rose-500/10"><ImagePlus aria-hidden="true" className="size-5" /></span><div><h3 id={`${inputId}-title`} className="font-bold">تصاویر محصول</h3><p className="mt-1 text-xs leading-5 text-slate-500 dark:text-slate-400">تصویر اصلی در کارت و صفحه محصول نمایش داده می‌شود؛ ترتیب گالری را با کشیدن یا دکمه‌های جابه‌جایی تنظیم کنید.</p></div></div>

        <input id={inputId} type="file" accept="image/jpeg,image/png,image/webp" multiple className="sr-only" disabled={disabled} aria-label="انتخاب چند تصویر محصول" onChange={event => { if (event.currentTarget.files) void addFiles(event.currentTarget.files); event.currentTarget.value = ""; }} />
        <label htmlFor={inputId} onDragOver={event => { event.preventDefault(); setDragActive(true); }} onDragLeave={event => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDragActive(false); }} onDrop={event => { event.preventDefault(); setDragActive(false); void addFiles(event.dataTransfer.files); }} className={`group flex min-h-40 cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-4 py-6 text-center transition focus-within:outline-none focus-within:ring-2 focus-within:ring-rose-400 ${dragActive ? "border-rose-400 bg-rose-50 dark:bg-rose-500/10" : "border-slate-300 bg-white hover:border-rose-300 hover:bg-rose-50/40 dark:border-white/15 dark:bg-[#11131b] dark:hover:bg-rose-500/[0.05]"} ${disabled ? "cursor-not-allowed opacity-60" : ""}`}>
            <span className="flex size-12 items-center justify-center rounded-2xl bg-rose-50 text-rose-500 transition group-hover:scale-105 dark:bg-rose-500/10"><UploadCloud aria-hidden="true" className="size-6" /></span>
            <span className="mt-3 font-semibold">تصاویر را اینجا رها کنید یا برای انتخاب کلیک کنید</span>
            <span className="mt-1 text-xs text-slate-500">چند فایل را هم‌زمان انتخاب کنید</span>
            <span className="mt-3 inline-flex min-h-9 items-center rounded-lg bg-rose-500 px-4 text-xs font-semibold text-white">انتخاب تصاویر</span>
            <span className="mt-3 text-[11px] leading-5 text-slate-500">JPEG، PNG یا WebP · حداکثر ۸ مگابایت · ۸۰۰۰×۸۰۰۰ پیکسل · ۴۰ مگاپیکسل</span>
        </label>

        {loadingExisting ? <p role="status" className="flex items-center gap-2 text-sm text-slate-500"><LoaderCircle aria-hidden="true" className="size-4 animate-spin" />در حال دریافت تصاویر ذخیره‌شده...</p> : null}
        {disabled && activeImages.length ? <p role="status" className="flex items-center gap-2 text-sm text-rose-600 dark:text-rose-300"><LoaderCircle aria-hidden="true" className="size-4 animate-spin" />در حال ذخیره تصاویر؛ پنجره را نبندید...</p> : null}
        {hasQueryError ? <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700 dark:border-rose-400/20 dark:bg-rose-500/10 dark:text-rose-200"><span>بارگیری تصاویر فعلی ممکن نشد. محصول ذخیره نشده است؛ برای تلاش دوباره اقدام کنید.</span><button type="button" onClick={() => { void existingImagesQuery.refetch(); }} className="min-h-9 rounded-lg border border-rose-300 px-3 font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 dark:border-rose-300/30">تلاش دوباره</button></div> : null}

        {primaryImage ? <figure className="relative aspect-[16/7] overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-white/10 dark:bg-[#11131b]"><Preview file={primaryImage.kind === "new" ? primaryImage.file : primaryImage.replacementFile} url={primaryImage.kind === "existing" ? productImageSrc({ id: primaryImage.id }) : undefined} altText={primaryImage.altText} isPrimary /><figcaption className="absolute inset-x-3 bottom-3 flex items-center justify-between gap-3 rounded-xl border border-white/20 bg-slate-950/75 px-3 py-2 text-xs font-semibold text-white backdrop-blur"><span className="truncate">{primaryImage.altText || (primaryImage.kind === "new" ? primaryImage.file.name : "تصویر اصلی محصول")}</span><span className="shrink-0 rounded-full bg-rose-500 px-2.5 py-1">تصویر اصلی</span></figcaption></figure> : <div className="rounded-xl border border-dashed border-slate-200 px-4 py-5 text-center text-sm text-slate-500 dark:border-white/10">هنوز تصویری انتخاب نشده است. برای نمایش محصول می‌توانید بعداً تصویر اضافه کنید.</div>}

        {activeImages.length ? <div aria-label="گالری تصاویر محصول" className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">{activeImages.map((image, index) => <ImageTile key={image.key} image={image} index={index} count={activeImages.length} disabled={disabled} onPrimary={() => setPrimary(image.key)} onRemove={() => removeItem(image)} onAltText={altText => updateItem(image.key, { altText })} onReplace={file => { void replaceItem(image.key, file); }} uploading={uploadingKey === image.key || (uploadingAll && (image.kind === "new" || Boolean(image.replacementFile)))} uploadError={uploadError?.key === image.key ? uploadError.message : undefined} onMove={offset => moveItem(image.key, offset)} onDragStart={() => { draggedKey.current = image.key; }} onDrop={() => dropOn(image.key)} />)}</div> : null}

        {images.some(image => image.deleted) ? <div className="space-y-2 rounded-xl border border-amber-200 bg-amber-50 p-3 dark:border-amber-300/15 dark:bg-amber-300/[0.06]"><p className="text-xs font-semibold text-amber-800 dark:text-amber-200">تصاویر زیر هنگام ذخیره حذف می‌شوند</p>{images.filter(image => image.deleted).map(image => <div key={image.key} className="flex items-center justify-between gap-3 text-xs"><span className="truncate">{image.altText || (image.kind === "existing" ? image.id : image.file.name)}</span><button type="button" disabled={disabled} onClick={() => restoreItem(image)} className="min-h-8 rounded-lg px-3 font-semibold text-amber-900 underline underline-offset-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 dark:text-amber-100">بازگردانی</button></div>)}</div> : null}

        {fileErrors.length ? <ul className="space-y-2" aria-label="خطاهای فایل‌های انتخاب‌شده">{fileErrors.map(error => <li key={error.id} role="alert" className="flex items-start justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800 dark:border-rose-400/20 dark:bg-rose-500/10 dark:text-rose-200"><span><bdi dir="auto" className="font-semibold">{error.name}</bdi>: {error.message}</span><button type="button" onClick={() => setFileErrors(previous => previous.filter(item => item.id !== error.id))} aria-label={`بستن خطای ${error.name}`} className="rounded p-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400"><X aria-hidden="true" className="size-4" /></button></li>)}</ul> : null}
        <p className="text-[11px] leading-5 text-slate-500">پیش‌نمایش‌ها در مرورگر ساخته می‌شوند؛ سرور همچنان محتوای واقعی، نوع فایل و محدودیت‌های پیکربندی‌شده را بررسی می‌کند.</p>
    </section>;
}

function useQueryImages(productId: string | undefined) {
    return useQuery({
        queryKey: ["admin", "product-images", productId],
        enabled: Boolean(productId),
        queryFn: async () => (await getBrowserApiClient().get<ApiSchemas["ProductImageListResponse"]>(`/products/${encodeURIComponent(productId!)}/images`)).data.data,
    });
}

function ImageTile({ image, index, count, disabled, onPrimary, onRemove, onAltText, onReplace, onMove, uploading, uploadError, onDragStart, onDrop }: {
    image: ProductImageDraft; index: number; count: number; disabled: boolean;
    onPrimary: () => void; onRemove: () => void; onAltText: (value: string) => void;
    onReplace: (file: File) => void; onMove: (offset: -1 | 1) => void; uploading: boolean; uploadError?: string;
    onDragStart: () => void; onDrop: () => void;
}) {
    const replaceId = useId();
    const file = image.kind === "new" ? image.file : image.replacementFile;
    const url = image.kind === "existing" ? productImageSrc({ id: image.id }) : undefined;
    const label = image.altText || (image.kind === "new" ? image.file.name : `تصویر ${index + 1}`);
    return <article data-image-key={image.key} data-image-name={image.kind === "new" ? image.file.name : image.altText || image.id} draggable={!disabled} aria-busy={uploading || undefined} onDragStart={event => { event.dataTransfer.effectAllowed = "move"; onDragStart(); }} onDragOver={event => event.preventDefault()} onDrop={event => { event.preventDefault(); onDrop(); }} className={`min-w-0 overflow-hidden rounded-xl border bg-white shadow-sm transition dark:bg-[#11131b] ${image.isPrimary ? "border-rose-400 ring-2 ring-rose-100 dark:ring-rose-500/20" : "border-slate-200 dark:border-white/10"}`}>
        <div className="relative aspect-square overflow-hidden bg-slate-100 dark:bg-white/[0.035]"><Preview file={file} url={url} altText={label} isPrimary={image.isPrimary} />{image.isPrimary ? <span className="absolute right-2 top-2 rounded-full bg-rose-500 px-2.5 py-1 text-[10px] font-bold text-white">تصویر اصلی</span> : null}<span className="absolute left-2 top-2 rounded-full bg-slate-950/70 px-2 py-1 text-[10px] font-semibold text-white">{(index + 1).toLocaleString("fa-IR")}</span>{file && image.kind === "existing" ? <span className="absolute inset-x-2 bottom-2 rounded-lg bg-blue-700/85 px-2 py-1 text-center text-[10px] font-semibold text-white">تصویر جایگزین آماده</span> : null}{uploading ? <span role="status" className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-slate-950/60 text-xs font-semibold text-white backdrop-blur-[1px]"><LoaderCircle aria-hidden="true" className="size-6 animate-spin" />در حال ارسال فایل…</span> : null}</div>
        {uploadError ? <p role="alert" className="px-2.5 pt-2 text-xs leading-5 text-rose-700 dark:text-rose-300">بارگذاری این تصویر ناموفق بود: {uploadError}</p> : null}
        <div className="space-y-2 p-2.5">
            <label htmlFor={`${replaceId}-alt`} className="sr-only">متن جایگزین تصویر {index + 1}</label>
            <input id={`${replaceId}-alt`} value={image.altText} onChange={event => onAltText(event.target.value)} maxLength={500} disabled={disabled} placeholder="متن جایگزین تصویر" className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs outline-none focus-visible:ring-2 focus-visible:ring-rose-400 disabled:opacity-60 dark:border-white/10 dark:bg-[#171923]" />
            <p dir="auto" title={image.kind === "new" ? image.file.name : image.id} className="truncate text-[10px] text-slate-500">{image.kind === "new" ? image.file.name : image.altText || `تصویر ${index + 1}`}</p>
            <div className="flex flex-wrap items-center justify-between gap-1">
                <div className="flex items-center gap-0.5">
                    <button type="button" draggable={false} disabled={disabled || index === 0} onClick={() => onMove(-1)} aria-label={`انتقال تصویر ${index + 1} به ابتدای گالری`} title="جابجایی به بالا" className="flex size-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400 disabled:opacity-35 dark:hover:bg-white/10"><ArrowUp aria-hidden="true" className="size-4" /></button>
                    <button type="button" draggable={false} disabled={disabled || index === count - 1} onClick={() => onMove(1)} aria-label={`انتقال تصویر ${index + 1} به انتهای گالری`} title="جابجایی به پایین" className="flex size-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400 disabled:opacity-35 dark:hover:bg-white/10"><ArrowDown aria-hidden="true" className="size-4" /></button>
                </div>
                <div className="flex items-center gap-0.5">
                    {!image.isPrimary ? <button type="button" draggable={false} disabled={disabled} onClick={onPrimary} aria-label={`تنظیم تصویر ${index + 1} به‌عنوان تصویر اصلی`} title="انتخاب تصویر اصلی" className="flex size-8 items-center justify-center rounded-lg text-amber-600 hover:bg-amber-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400 disabled:opacity-50 dark:hover:bg-amber-400/10"><Star aria-hidden="true" className="size-4" /></button> : <span aria-label="تصویر اصلی" className="flex size-8 items-center justify-center text-amber-500"><Star aria-hidden="true" className="size-4 fill-current" /></span>}
                    {image.kind === "existing" ? <><input id={replaceId} type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" disabled={disabled} aria-label={`انتخاب فایل جایگزین برای تصویر ${index + 1}`} onChange={event => { const replacement = event.currentTarget.files?.[0]; if (replacement) onReplace(replacement); event.currentTarget.value = ""; }} /><label htmlFor={replaceId} title="جایگزینی تصویر" className="flex size-8 cursor-pointer items-center justify-center rounded-lg text-blue-600 hover:bg-blue-50 focus-within:ring-2 focus-within:ring-rose-400 dark:hover:bg-blue-400/10"><Replace aria-hidden="true" className="size-4" /></label></> : null}
                    <button type="button" draggable={false} disabled={disabled} onClick={onRemove} aria-label={`حذف تصویر ${index + 1}`} title="حذف تصویر" className="flex size-8 items-center justify-center rounded-lg text-rose-600 hover:bg-rose-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400 disabled:opacity-50 dark:hover:bg-rose-500/10"><Trash2 aria-hidden="true" className="size-4" /></button>
                </div>
            </div>
            <p className="flex items-center gap-1 text-[10px] text-slate-400"><span aria-hidden="true">⠿</span>برای مرتب‌سازی بکشید</p>
        </div>
    </article>;
}
