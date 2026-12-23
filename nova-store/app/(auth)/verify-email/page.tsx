import { Suspense } from "react";
import { VerifyEmailView } from "@/features/auth/components/verify-email-view";
export default function VerifyEmailPage(){return <Suspense fallback={<main className="p-12 text-center" role="status">در حال باز کردن پیوند تأیید...</main>}><VerifyEmailView/></Suspense>;}
