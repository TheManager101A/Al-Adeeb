"use client";

import { VariantRows } from "@/components/admin/variant-rows";
import { useActionState } from "react";
import { changePassword, createProduct, signIn, type FormState } from "@/app/admin/actions";

const field = "w-full rounded-xl border-2 border-line bg-white px-4 py-3 text-[17px] outline-none focus:border-purple";
const btn = "btn btn-primary btn-lg btn-block";

function Msg({ s }: { s: FormState }) {
  if (s.error) return <p role="alert" className="rounded-xl bg-red-50 p-3 font-bold text-red-700">{s.error}</p>;
  return null;
}

export function LoginForm() {
  const [s, action, pending] = useActionState<FormState, FormData>(signIn, {});
  return (
    <form action={action} className="flex flex-col gap-4">
      <label className="flex flex-col gap-1.5 font-bold">الإيميل
        <input name="email" type="email" required dir="ltr" autoComplete="username" className={`${field} text-end`} />
      </label>
      <label className="flex flex-col gap-1.5 font-bold">كلمة السر
        <input name="password" type="password" required dir="ltr" autoComplete="current-password" className={`${field} text-end`} />
      </label>
      <Msg s={s} />
      <button disabled={pending} className={btn}>{pending ? "..." : "دخول"}</button>
    </form>
  );
}

export function ChangePasswordForm() {
  const [s, action, pending] = useActionState<FormState, FormData>(changePassword, {});
  return (
    <form action={action} className="flex flex-col gap-4">
      <label className="flex flex-col gap-1.5 font-bold">كلمة السر الجديدة
        <input name="password" type="password" required minLength={10} dir="ltr" autoComplete="new-password" className={`${field} text-end`} />
      </label>
      <label className="flex flex-col gap-1.5 font-bold">تأكيد كلمة السر
        <input name="confirm" type="password" required minLength={10} dir="ltr" autoComplete="new-password" className={`${field} text-end`} />
      </label>
      <p className="text-sm text-muted">10 أحرف على الأقل، فيها أحرف وأرقام.</p>
      <Msg s={s} />
      <button disabled={pending} className={btn}>{pending ? "..." : "حفظ ومتابعة"}</button>
    </form>
  );
}

export function NewProductForm({ categories }: { categories: { id: string; name_ar: string }[] }) {
  const [s, action, pending] = useActionState<FormState, FormData>(createProduct, {});
  const box = "grid gap-4 rounded-[20px] border border-line bg-white p-5 md:grid-cols-2";
  return (
    <form action={action} className="flex max-w-4xl flex-col gap-5">
      <fieldset className={box}>
        <legend className="px-1 font-display text-lg font-bold text-navy">المنتج</legend>
        <label className="flex flex-col gap-1.5 font-bold md:col-span-2">اسم المنتج (عربي)
          <input name="name_ar" required placeholder="مثال: شامبو زيت الأرغان 500 مل" className={field} />
        </label>
        <label className="flex flex-col gap-1.5 font-bold">الاسم بالإنجليزي (اختياري)
          <input name="name_en" dir="ltr" placeholder="Argan oil shampoo" className={`${field} text-end`} />
        </label>
        <label className="flex flex-col gap-1.5 font-bold">الماركة (اختياري)
          <input name="brand" className={field} />
        </label>
        <label className="flex flex-col gap-1.5 font-bold">القسم
          <select name="category_id" className={field}>
            <option value="">بدون قسم</option>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name_ar}</option>)}
          </select>
        </label>
        <label className="flex flex-col gap-1.5 font-bold">الرابط بالإنجليزي (اختياري)
          <input name="slug" dir="ltr" placeholder="argan-shampoo-500" className={`${field} text-end`} />
        </label>
      </fieldset>

      <fieldset className={box}>
        <legend className="px-1 font-display text-lg font-bold text-navy">الأسعار</legend>
        <label className="flex flex-col gap-1.5 font-bold">سعر المفرق للحبة (₪)
          <input name="price" type="number" step="0.01" min="0" required dir="ltr" className={`${field} text-end`} />
        </label>
        <label className="flex flex-col gap-1.5 font-bold">سعر عرض للمفرق (اختياري)
          <input name="sale_price" type="number" step="0.01" min="0" dir="ltr" className={`${field} text-end`} />
        </label>
        <label className="flex flex-col gap-1.5 font-bold text-purple">سعر الجملة للحبة (₪)
          <input name="wholesale_price" type="number" step="0.01" min="0" dir="ltr" className={`${field} text-end`} />
        </label>
        <label className="flex flex-col gap-1.5 font-bold text-purple">سعر كبار التجار للحبة (اختياري)
          <input name="wholesale_vip_price" type="number" step="0.01" min="0" dir="ltr" className={`${field} text-end`} />
        </label>
        <label className="flex flex-col gap-1.5 font-bold">عدد الحبات بالكرتونة
          <input name="pack_size" type="number" step="1" min="1" defaultValue={12} dir="ltr" className={`${field} text-end`} />
        </label>
        <label className="flex flex-col gap-1.5 font-bold">سعر التكلفة للحبة (اختياري)
          <input name="cost" type="number" step="0.01" min="0" dir="ltr" className={`${field} text-end`} />
        </label>
      </fieldset>

      <div className="flex flex-col gap-2">
        <span className="font-bold">الأحجام / الألوان والكمية والباركود</span>
        <VariantRows withColor />
        <span className="text-sm text-muted">لكل حجم أو لون باركود خاص. حط المؤشر بخانة الباركود وامسح الملصق بالقارئ.</span>
      </div>

      <label className="flex flex-col gap-1.5 font-bold">روابط الصور (رابط بكل سطر، أو ارفع الصور بعد الحفظ)
        <textarea name="images" rows={2} dir="ltr" placeholder="https://..." className={field} />
      </label>
      <label className="flex flex-col gap-1.5 font-bold">الوصف (اختياري)
        <textarea name="description" rows={3} className={field} />
      </label>
      <div className="flex flex-wrap gap-x-6 gap-y-2 font-bold">
        <label className="flex items-center gap-2"><input type="checkbox" name="show_retail" defaultChecked className="h-5 w-5 accent-[#e5007e]" /> يظهر بالمتجر (مفرق)</label>
        <label className="flex items-center gap-2"><input type="checkbox" name="show_wholesale" defaultChecked className="h-5 w-5 accent-[#652583]" /> يظهر لتجار الجملة</label>
        <label className="flex items-center gap-2"><input type="checkbox" name="is_new" className="h-5 w-5" /> علّمه كمنتج جديد</label>
        <label className="flex items-center gap-2"><input type="checkbox" name="publish" className="h-5 w-5" /> انشره مباشرة</label>
      </div>
      <Msg s={s} />
      <button disabled={pending} className={btn}>{pending ? "..." : "حفظ المنتج"}</button>
    </form>
  );
}
