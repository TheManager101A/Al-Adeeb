import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { PageTitle, StoreShell } from "@/components/store/shell";
import { TraderLoginForm } from "@/components/wholesale/forms";
import { getTrader } from "@/lib/trader";

export const metadata: Metadata = { title: "دخول تجار الجملة | معرض الأديب" };

async function AlreadyIn() {
  const t = await getTrader();
  if (t) redirect("/wholesale");
  return null;
}

export default function TraderLoginPage() {
  return (
    <StoreShell>
      <Suspense fallback={null}><AlreadyIn /></Suspense>
      <PageTitle tone="purple" crumbs={[{ label: "الرئيسية", en: "Home", href: "/" }, { label: "بوابة تجار الجملة", en: "Wholesale portal" }]}>بوابة تجار الجملة</PageTitle>
      <section className="flex w-full flex-wrap items-start gap-10 px-4 py-10 md:px-8 xl:px-12">
        <div className="flex min-w-[min(20rem,100%)] flex-1 flex-col gap-4 text-[17px] leading-8">
          <h2 className="font-display text-2xl font-extrabold text-navy">أسعار الجملة لأصحاب المحلات</h2>
          <p className="text-muted">حسابات الجملة بتنعمل من المالك فقط. ادخل بالبريد وكلمة السر اللي استلمتهم من الإدارة، وبتشوف أسعارك الخاصة والكميات بالكرتونة.</p>
          <ul className="flex flex-col gap-2">
            <li>• تختار طلبيتك بالكرتونة وبتشوف المجموع مباشرة</li>
            <li>• الطلبية بتوصل للإدارة فوراً وبتتابع حالتها</li>
            <li>• كشف حساب واضح بطلبياتك ودفعاتك</li>
          </ul>
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-purple-soft p-4">
            <span className="text-[15px] text-purple">تاجر جديد وما عندك حساب؟</span>
            <a href="/wholesale/apply" className="btn btn-purple btn-sm">قدّم طلب حساب تاجر</a>
          </div>
        </div>
        <div className="order-first w-full max-w-md flex-1 rounded-[26px] border border-line p-5 shadow-[0_20px_50px_rgba(27,27,53,.08)] sm:p-7 md:order-none">
          <TraderLoginForm />
        </div>
      </section>
    </StoreShell>
  );
}
