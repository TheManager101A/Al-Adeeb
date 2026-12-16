import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { StoreShell } from "@/components/store/shell";
import { TraderPasswordForm } from "@/components/wholesale/forms";
import { getTrader } from "@/lib/trader";

export const metadata: Metadata = { title: "تغيير كلمة السر | معرض الأديب", robots: { index: false } };

async function Guard() {
  const t = await getTrader();
  if (!t) redirect("/wholesale/login");
  return (
    <div className="w-full max-w-md rounded-[26px] border border-line p-8 shadow-xl">
      <h1 className="mb-2 text-center font-display text-2xl font-extrabold text-navy">اختر كلمة سر جديدة</h1>
      <p className="mb-6 text-center text-muted">أهلاً {t.shopName}. كلمة السر اللي استلمتها مؤقتة، غيّرها قبل ما تكمل.</p>
      <TraderPasswordForm />
    </div>
  );
}

export default function TraderPasswordPage() {
  return (
    <StoreShell>
      <section className="flex justify-center px-4 py-14"><Suspense fallback={null}><Guard /></Suspense></section>
    </StoreShell>
  );
}
