import type { Metadata } from "next";
import { PageTitle, StoreShell } from "@/components/store/shell";
import { ApplicationStatusForm, TraderApplyForm } from "@/components/wholesale/apply-form";

export const metadata: Metadata = { title: "طلب حساب تاجر | معرض الأديب" };

export default function ApplyPage() {
  return (
    <StoreShell>
      <PageTitle tone="purple" crumbs={[{ label: "الرئيسية", en: "Home", href: "/" }, { label: "بوابة تجار الجملة", href: "/wholesale/login" }, { label: "طلب حساب تاجر" }]}>
        طلب حساب تاجر جملة
      </PageTitle>
      <section className="flex w-full flex-wrap items-start gap-8 px-4 py-10 md:px-8 xl:px-12">
        <div className="min-w-0 flex-[999_1_620px]">
          <p className="mb-6 max-w-3xl text-[17px] leading-8 text-muted">
            عبّي معلوماتك الرسمية كما هي بالهوية. الطلب بيوصل للمالك، وبعد ما يتأكد من المعلومات بيفتحلك حساب وبيبعتلك الإيميل وكلمة السر على رقم جوالك.
          </p>
          <TraderApplyForm />
        </div>
        <aside className="flex flex-[1_1_300px] flex-col gap-4">
          <div className="rounded-[22px] bg-purple-soft p-5">
            <h2 className="mb-2 font-display text-lg font-bold text-purple">كيف بتمشي العملية؟</h2>
            <ol className="flex list-decimal flex-col gap-2 ps-5 text-[15px] leading-7">
              <li>بتعبّي الطلب وبتاخذ رقم طلب.</li>
              <li>الإدارة بتراجع معلوماتك وبتتواصل معك.</li>
              <li>إذا انقبل الطلب بتوصلك بيانات الدخول.</li>
              <li>بتدخل من صفحة التجار وبتغيّر كلمة السر أول مرة.</li>
            </ol>
          </div>
          <div className="rounded-[22px] border border-line p-5">
            <h2 className="mb-3 font-display text-lg font-bold text-navy">تابع طلبك</h2>
            <ApplicationStatusForm />
          </div>
        </aside>
      </section>
    </StoreShell>
  );
}
