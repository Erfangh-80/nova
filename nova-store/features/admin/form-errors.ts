import type { FieldPath, FieldValues, UseFormSetError } from "react-hook-form";
import { ApiError } from "@/lib/api/errors";

export function applyApiFieldErrors<T extends FieldValues>(
    error: unknown,
    setError: UseFormSetError<T>,
): boolean {
    if (!(error instanceof ApiError) || !Object.keys(error.fieldErrors).length) return false;
    for (const [key, messages] of Object.entries(error.fieldErrors)) {
        const field = (key.split(".").at(-1) ?? key) as FieldPath<T>;
        const message = messages[0];
        if (message) setError(field, { type: "server", message });
    }
    return true;
}

export function getAdminSubmissionError(error: unknown): string {
    if (error instanceof ApiError) {
        if (error.status === 401) return "نشست شما پایان یافته است؛ دوباره وارد شوید.";
        if (error.status === 403) return "دسترسی مدیر برای این عملیات تأیید نشد.";
        return error.message;
    }
    return "ذخیره اطلاعات ناموفق بود. دوباره تلاش کنید.";
}
