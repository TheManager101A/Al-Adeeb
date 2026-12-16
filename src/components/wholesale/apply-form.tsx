"use client";

import Link from "next/link";
import { useActionState } from "react";
import { checkApplication, submitTraderApplication, type ApplyState, type StatusState } from "@/app/wholesale/actions";

export const GOVERNORATES = [
  "جنين", "طوباس", "نابلس", "طولكرم", "قلقيلية", "سلفيت", "رام الله والبيرة", "أريحا والأغوار",
  "القدس", "بيت لحم", "الخليل", "الداخل",
];

const field = "w-full rounded-xl border-2 border-line bg-white px-4 py-3 text-[16px] outline-none focus:border-purple";

function F({ label, name, req = true, hint, ...rest }: { label: string; name: string; req?: boolean; hint?: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="flex flex-col gap-1.5 font-bold">
      <span>{label}{req ? <span className="text-brand"> *</span> : <span className="font-normal text-muted"> (اختياري)</span>}</span>
      <input name={name} required={req} className={field} {...rest} />
      {hint && <span className="text-sm font-normal text-muted">{hint}</span>}
    </label>
  );
}

export function TraderApplyForm() {
  const [s, action, pending] = useActionState<ApplyState, FormData>(submitTraderApplication, {});
  const v = s.values ?? {};
  if (s.number) {
    return (
      <div role="status" className="flex flex-col items-start gap-4 rounded-[24px] border-2 border-purple bg-purple-soft p-6">
        <h2 className="font-display text-2xl font-extrabold text-navy">وصل طلبك للإدارة</h2>
        <p className="text-lg">رقم طلبك: <b className="font-display text-2xl text-purple">{s.number}</b></p>
        <p className="leading-8 text-muted">احتفظ برقم الطلب. الإدارة بتراجع معلوماتك وبتتواصل معك على رقم جوالك، وإذا انقبل الطلب بتوصلك بيانات الدخول (الإيميل وكلمة السر). بتقدر تتابع حالة الطلب من نفس الصفحة.</p>
        <Link href="/wholesale/login" className="btn btn-purple">صفحة دخول التجار</Link>
      </div>
    );
  }
  return (
    <form action={action} className="flex flex-col gap-6">
      <fieldset className="grid gap-4 rounded-[22px] border border-line bg-white p-5 sm:grid-cols-2 lg:grid-cols-4">
        <legend className="px-1 font-display text-lg font-bold text-navy">الاسم الرباعي (كما في الهوية)</legend>
        <F label="الاسم الأول" name="first" defaultValue={v.first} autoComplete="given-name" />
        <F label="اسم الأب" name="father" defaultValue={v.father} />
        <F label="اسم الجد" name="grandfather" defaultValue={v.grandfather} />
        <F label="اسم العائلة" name="family" defaultValue={v.family} autoComplete="family-name" />
      </fieldset>

      <fieldset className="grid gap-4 rounded-[22px] border border-line bg-white p-5 sm:grid-cols-2 lg:grid-cols-3">
        <legend className="px-1 font-display text-lg font-bold text-navy">البيانات الرسمية والتواصل</legend>
        <F label="رقم الهوية" name="id_number" defaultValue={v.id_number} inputMode="numeric" dir="ltr" maxLength={11} pattern="[0-9 \-]{9,11}" hint="9 أرقام" />
        <F label="رقم الجوال للتواصل" name="phone" defaultValue={v.phone} type="tel" inputMode="tel" dir="ltr" autoComplete="tel" placeholder="05X XXX XXXX" />
        <F label="اسم المحل" name="shop" req={false} defaultValue={v.shop} />
      </fieldset>

      <fieldset className="grid gap-4 rounded-[22px] border border-line bg-white p-5 sm:grid-cols-2 lg:grid-cols-3">
        <legend className="px-1 font-display text-lg font-bold text-navy">الموقع</legend>
        <label className="flex flex-col gap-1.5 font-bold">
          <span>المحافظة<span className="text-brand"> *</span></span>
          <select name="governorate" required defaultValue={v.governorate ?? ""} className={field}>
            <option value="" disabled>اختر المحافظة</option>
            {GOVERNORATES.map((g) => <option key={g} value={g}>{g}</option>)}
          </select>
        </label>
        <F label="المدينة" name="city" defaultValue={v.city} />
        <F label="القرية" name="village" req={false} defaultValue={v.village} />
        <label className="flex flex-col gap-1.5 font-bold sm:col-span-2 lg:col-span-3">
          <span>تفاصيل العنوان <span className="font-normal text-muted">(اختياري)</span></span>
          <input name="address" defaultValue={v.address} placeholder="الشارع، أقرب معلم" className={field} />
        </label>
      </fieldset>

      <label className="flex flex-col gap-1.5 font-bold">
        <span>ملاحظات للإدارة <span className="font-normal text-muted">(اختياري)</span></span>
        <textarea name="notes" rows={3} maxLength={500} defaultValue={v.notes} placeholder="مثلاً: نوع المحل، الأصناف اللي بتهمك" className={field} />
      </label>

      <label className="flex items-start gap-3 text-[15px]">
        <input type="checkbox" name="consent" required className="mt-1 h-5 w-5 accent-[#6b2f8e]" />
        <span>بأكد إن المعلومات صحيحة، وموافق إن الإدارة تستخدمها لمراجعة الطلب وفتح حساب الجملة.</span>
      </label>

      {s.error && <p role="alert" className="rounded-xl bg-red-50 p-3 font-bold text-red-700">{s.error}</p>}
      <button disabled={pending} className="btn btn-purple btn-lg self-start">{pending ? "جاري الإرسال…" : "إرسال الطلب"}</button>
    </form>
  );
}

const STATUS: Record<string, [string, string]> = {
  pending: ["قيد المراجعة", "bg-peach text-orange-deep"],
  approved: ["تمت الموافقة — بيانات الدخول بتوصلك من الإدارة", "bg-green-100 text-green-800"],
  rejected: ["ما انقبل الطلب", "bg-red-50 text-red-700"],
};

export function ApplicationStatusForm() {
  const [s, action, pending] = useActionState<StatusState, FormData>(checkApplication, {});
  return (
    <form action={action} className="flex flex-col gap-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="flex flex-col gap-1.5 font-bold">رقم الطلب<input name="number" inputMode="numeric" dir="ltr" required className={field} /></label>
        <label className="flex flex-col gap-1.5 font-bold">رقم الهوية<input name="id_number" inputMode="numeric" dir="ltr" required className={field} /></label>
      </div>
      <button disabled={pending} className="btn btn-dark self-start">{pending ? "..." : "عرض حالة الطلب"}</button>
      {s.error && <p role="alert" className="font-bold text-red-700">{s.error}</p>}
      {s.status && (
        <p role="status" className={`rounded-xl p-3 font-bold ${STATUS[s.status]?.[1] ?? "bg-mist"}`}>
          {STATUS[s.status]?.[0] ?? s.status}{s.note ? ` · ${s.note}` : ""}
        </p>
      )}
    </form>
  );
}
