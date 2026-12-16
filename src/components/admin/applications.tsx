"use client";

import { useActionState } from "react";
import { approveApplication, rejectApplication, type ApproveState } from "@/app/admin/modules";
import { inputCls } from "./action-form";

export type Application = {
  id: string; number: number; full_name: string; first_name: string; id_number: string; phone: string; shop_name: string | null;
  governorate: string; city: string; village: string | null; address_details: string | null; notes: string | null; created_at: string;
};

function suggestPassword() {
  const a = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";
  const bytes = new Uint32Array(8);
  crypto.getRandomValues(bytes);
  return "Adeeb-" + Array.from(bytes, (b) => a[b % a.length]).join("") + "7";
}

export function ApplicationCard({ app, canDecide }: { app: Application; canDecide: boolean }) {
  const [ok, approve, approving] = useActionState<ApproveState, FormData>(approveApplication, {});
  const [no, reject, rejecting] = useActionState<{ ok?: string; error?: string }, FormData>(rejectApplication, {});
  const row = (k: string, v: React.ReactNode) => (
    <div className="flex flex-col"><dt className="text-[13px] text-muted">{k}</dt><dd className="font-semibold">{v}</dd></div>
  );
  const place = [app.governorate, app.city, app.village].filter(Boolean).join(" · ");

  if (ok.email) {
    return (
      <article className="rounded-[20px] border-2 border-green-600 bg-green-50 p-5">
        <h3 className="font-display text-lg font-bold text-green-900">تم فتح حساب {app.full_name}</h3>
        <p className="mt-2">الإيميل: <b dir="ltr">{ok.email}</b> · كلمة السر المؤقتة: <b dir="ltr">{ok.password}</b></p>
        <p className="mt-1 text-sm text-muted">ابعتهم للتاجر. التاجر بيغيّر كلمة السر أول ما يدخل.</p>
        {ok.whatsapp && <a href={ok.whatsapp} target="_blank" rel="noopener noreferrer" className="btn btn-sm mt-3 bg-[#25D366] text-white">إرسال البيانات على واتساب</a>}
      </article>
    );
  }
  if (no.ok) return <article className="rounded-[20px] border border-line bg-mist p-5 text-muted">طلب #{app.number} ({app.full_name}): انرفض.</article>;

  return (
    <article className="flex flex-col gap-4 rounded-[20px] border-2 border-purple/30 bg-white p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="font-display text-lg font-bold text-navy">{app.full_name}</h3>
        <span className="text-sm text-muted">طلب #{app.number} · {new Date(app.created_at).toLocaleDateString("en-GB", { timeZone: "Asia/Jerusalem" })}</span>
      </div>
      <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {row("رقم الهوية", <span dir="ltr">{app.id_number}</span>)}
        {row("رقم الجوال", <a dir="ltr" href={`tel:${app.phone}`} className="text-brand">{app.phone}</a>)}
        {row("الموقع", place)}
        {row("اسم المحل", app.shop_name ?? "—")}
        {app.address_details && row("العنوان", app.address_details)}
        {app.notes && row("ملاحظات", app.notes)}
      </dl>
      {canDecide && (
        <div className="flex flex-wrap items-start gap-4 border-t border-line pt-4">
          <form action={approve} className="grid min-w-0 flex-[3_1_420px] gap-3 sm:grid-cols-2">
            <input type="hidden" name="id" value={app.id} />
            <input type="hidden" name="phone" value={app.phone} />
            <input type="hidden" name="name" value={app.first_name} />
            <label className="flex flex-col gap-1 text-sm font-bold">إيميل الدخول للتاجر<input name="email" type="email" required dir="ltr" className={inputCls} placeholder="shop@aladeeb.ps" /></label>
            <label className="flex flex-col gap-1 text-sm font-bold">كلمة سر مؤقتة<input name="password" required minLength={8} dir="ltr" defaultValue={suggestPassword()} className={inputCls} /></label>
            <label className="flex flex-col gap-1 text-sm font-bold">سقف الدين (₪)<input name="limit" type="number" min={0} defaultValue={0} dir="ltr" className={inputCls} /></label>
            <label className="flex flex-col gap-1 text-sm font-bold">قائمة الأسعار<select name="tier" className={inputCls}><option value="standard">جملة عادية</option><option value="vip">كبار التجار</option></select></label>
            {ok.error && <p role="alert" className="font-bold text-red-700 sm:col-span-2">{ok.error}</p>}
            <button disabled={approving} className="btn btn-purple sm:col-span-2">{approving ? "..." : "موافقة وفتح الحساب"}</button>
          </form>
          <form action={reject} className="flex min-w-0 flex-[1_1_220px] flex-col gap-2">
            <input type="hidden" name="id" value={app.id} />
            <label className="flex flex-col gap-1 text-sm font-bold">سبب الرفض (بيشوفه التاجر)<input name="note" className={inputCls} placeholder="مثلاً: المعلومات غير مكتملة" /></label>
            {no.error && <p role="alert" className="font-bold text-red-700">{no.error}</p>}
            <button disabled={rejecting} className="btn btn-soft">{rejecting ? "..." : "رفض الطلب"}</button>
          </form>
        </div>
      )}
    </article>
  );
}
