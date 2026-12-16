import { Suspense } from "react";
import { saveSettings } from "@/app/admin/modules";
import { ActionForm, Field, inputCls } from "@/components/admin/action-form";
import { Card } from "@/components/admin/bits";
import { requireStaff } from "@/lib/auth";
import { createServerSupabase } from "@/lib/supabase/server";
import { parseZones } from "@/lib/settings";

async function Content() {
  await requireStaff(["owner"]);
  const db = await createServerSupabase();
  const { data } = await db.from("adeeb_settings").select("key, value");
  const s = Object.fromEntries((data ?? []).map((r) => [r.key, r.value]));
  const txt = (k: string) => (typeof s[k] === "string" ? (s[k] as string) : s[k] == null ? "" : String(s[k]));
  const fee = (id: string) => parseZones(s.delivery_zones).find((z) => z.id === id)?.fee ?? 0;
  return (
    <Card className="max-w-2xl">
      <ActionForm action={saveSettings} label="حفظ الإعدادات">
        <div className="grid gap-3 sm:grid-cols-3">
          <Field label="توصيل الضفة الغربية (₪)"><input name="fee_west_bank" type="number" min={0} step="0.5" defaultValue={fee("west_bank")} dir="ltr" className={inputCls} /></Field>
          <Field label="توصيل القدس (₪)"><input name="fee_jerusalem" type="number" min={0} step="0.5" defaultValue={fee("jerusalem")} dir="ltr" className={inputCls} /></Field>
          <Field label="توصيل الداخل (₪)"><input name="fee_inside" type="number" min={0} step="0.5" defaultValue={fee("inside")} dir="ltr" className={inputCls} /></Field>
        </div>
        <Field label="توصيل مجاني للطلبات فوق (₪، صفر = لا يوجد)"><input name="free_delivery_over" type="number" min={0} step="1" defaultValue={txt("free_delivery_over") || 0} dir="ltr" className={inputCls} /></Field>
        <Field label="الشريط العلوي بالمتجر"><input name="announcement" defaultValue={txt("announcement")} className={inputCls} /></Field>
        <Field label="رقم واتساب (مع رمز الدولة، بدون +)"><input name="whatsapp" defaultValue={txt("whatsapp")} dir="ltr" placeholder="9705XXXXXXXX" className={inputCls} /></Field>
        <Field label="هاتف المتجر"><input name="store_phone" defaultValue={txt("store_phone")} dir="ltr" className={inputCls} /></Field>
        <Field label="عنوان المعرض"><input name="store_address" defaultValue={txt("store_address")} className={inputCls} /></Field>
        <Field label="ساعات الدوام"><input name="opening_hours" defaultValue={txt("opening_hours")} placeholder="يومياً 9:00 – 21:00" className={inputCls} /></Field>
        <Field label="سياسة الخصوصية"><textarea name="privacy_policy" rows={6} defaultValue={txt("privacy_policy")} className={inputCls} /></Field>
        <Field label="سياسة الإرجاع والاستبدال"><textarea name="refund_policy" rows={6} defaultValue={txt("refund_policy")} className={inputCls} /></Field>
      </ActionForm>
    </Card>
  );
}
export default function SettingsPage() {
  return <div className="flex flex-col gap-6"><h1 className="font-display text-3xl font-extrabold text-navy">إعدادات المتجر</h1><Suspense fallback={<p>...</p>}><Content /></Suspense></div>;
}
