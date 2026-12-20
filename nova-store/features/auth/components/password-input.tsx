"use client";

import { useState } from "react";
import { Eye, EyeOff, LockKeyhole } from "lucide-react";

import { Input } from "@/components/ui/input";

type PasswordInputProps = {
    id: string;
    name?: string;
    label: string;
    placeholder?: string;
    autoComplete?: string;
    required?: boolean;
    minLength?: number;
    maxLength?: number;
    error?: string;
};

export function PasswordInput({
    id,
    name = "password",
    label,
    placeholder = "رمز عبور را وارد کنید",
    autoComplete = "current-password",
    required = true,
    minLength = 8,
    maxLength = 128,
    error,
}: PasswordInputProps) {
    const [visible, setVisible] = useState(false);
    const errorId = `${id}-error`;

    return (
        <div className="space-y-2">
            <label
                htmlFor={id}
                className="text-sm font-semibold text-foreground"
            >
                {label}
            </label>

            <div className="relative">
                <LockKeyhole className="absolute right-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />

                <Input
                    id={id}
                    name={name}
                    type={visible ? "text" : "password"}
                    autoComplete={autoComplete}
                    placeholder={placeholder}
                    required={required}
                    minLength={minLength}
                    maxLength={maxLength}
                    aria-invalid={Boolean(error)}
                    aria-describedby={error ? errorId : undefined}
                    className="h-12 rounded-xl px-10"
                />

                <button
                    type="button"
                    onClick={() => setVisible((current) => !current)}
                    aria-label={visible ? "مخفی کردن رمز عبور" : "نمایش رمز عبور"}
                    aria-pressed={visible}
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground transition hover:text-foreground"
                >
                    {visible ? (
                        <EyeOff className="size-4" />
                    ) : (
                        <Eye className="size-4" />
                    )}
                </button>
            </div>

            {error ? (
                <p
                    id={errorId}
                    role="alert"
                    className="text-xs leading-6 text-destructive"
                >
                    {error}
                </p>
            ) : null}
        </div>
    );
}
