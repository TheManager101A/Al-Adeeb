import Link from "next/link";
import { Suspense } from "react";
import { createTrader } from "@/app/admin/modules";
import { ActionForm, Field, inputCls } from "@/components/admin/action-form";
import { ApplicationCard, type Application } from "@/components/admin/applications";
import { Card, Stat, money, td, th } from "@/components/admin/bits";
import { requireStaff } from "@/lib/auth";
import { createServerSupabase } from "@/lib/supabase/server";
import { daysAgoISO } from "@/lib/tz";

async function Content() {
  const staff = await requireStaff(["owner", "accountant"]);
  const db = await createServerSupabase();
  const [{ data: traders }, { data: ledger }, { data: month }, { data: apps }] = await Promise.all([
    db.from("adeeb_traders").select("id, shop_name, owner_name, email, phone, city, credit_limit, price_tier, active").order("shop_name"),
    db.from("adeeb_trader_ledger").select("trader_id, amount").limit(20000),
    db.from("adeeb_orders").select("trader_id, total, created_at").eq("channel", "wholesale").not("status", "in", "(cancelled,returned,new)")
      .gte("created_at", daysAgoISO(30)).limit(5000),
    db.from("adeeb_trader_applications").select("*").eq("status", "pending").order("created_at"),
  ]);
  const pending: Application[] = (apps ?? []).map((a) => ({ ...a, full_name: [a.first_name, a.father_name, a.grandfather_name, a.family_name].join(" ") }));
  const bal = new Map<string, number>();
  (ledger ?? []).forEach((l) => bal.set(l.trader_id, (bal.get(l.trader_id) ?? 0) + Number(l.amount)));
  const owed = [...bal.values()].reduce((a, b) => a + Math.max(0, b), 0);
  const over = (traders ?? []).filter((t) => Number(t.credit_limit) > 0 && (bal.get(t.id) ?? 0) > Number(t.credit_limit)).length;
  const sales = (month ?? []).reduce((a, o) => a + Number(o.total), 0);
  return (
    <div className="flex flex-col gap-5">
      {pending.length > 0 && (
        <section className="flex flex-col gap-3 rounded-[22px] bg-purple-soft p-4 md:p-5">
          <h2 className="font-display text-xl font-bold text-purple">طلبات حسابات جديدة ({pending.length})</h2>
          <p className="text-sm text-muted">تأكد من الاسم ورقم الهوية بالتواصل مع التاجر قبل الموافقة.</p>
          {pending.map((a) => <ApplicationCard key={a.id} app={a} canDecide={staff.role === "owner"} />)}
        </section>
      )}
      <div className="grid gap-4 sm:grid-cols-3">
        <Stat label="حسابات جملة فعّالة" value={String((traders ?? []).filter((t) => t.active).length)} hint={`${(traders ?? []).filter((t) => !t.active).length} موقوفة`} />
        <Stat label="ديون التجار المستحقة" value={money(owed)} hint={over ? `${over} تجاوزوا سقف الدين` : "ولا تاجر متجاوز السقف"} />
        <Stat label="مبيعات الجملة آخر 30 يوم" value={money(sales)} />
      </div>
      <div className="flex flex-wrap items-start gap-5">
        <Card title="حسابات التجار" className="min-w-0 flex-[999_1_620px] overflow-x-auto p-0">
          <table className="w-full min-w-[760px]">
            <thead><tr className="bg-mist"><th className={th}>المحل</th><th className={th}>بريد الدخول</th><th className={th}>المدينة</th><th className={th}>الرصيد</th><th className={th}>سقف الدين</th><th className={th}>الحالة</th><th className={th}><span className="sr-only">فتح</span></th></tr></thead>
            <tbody>
              {(traders ?? []).map((t) => {
                const b = bal.get(t.id) ?? 0;
                return (
                  <tr key={t.id} className="border-t border-line">
                    <td className={td}><b className="block">{t.shop_name}</b><span className="text-sm text-muted">{t.owner_name ?? ""}{t.price_tier === "vip" ? " · كبار التجار" : ""}</span></td>
                    <td className={td} dir="ltr" style={{ textAlign: "start" }}>{t.email}</td>
                    <td className={td}>{t.city ?? "—"}</td>
                    <td className={`${td} font-bold ${b > Number(t.credit_limit) && Number(t.credit_limit) > 0 ? "text-red-700" : ""}`}>{money(b)}</td>
                    <td className={td}>{money(t.credit_limit)}</td>
                    <td className={td}><span className={`rounded-full px-3 py-1 text-sm font-bold ${t.active ? "bg-green-100 text-green-800" : "bg-mist text-muted"}`}>{t.active ? "فعّال" : "موقوف"}</span></td>
                    <td className={td}><Link href={`/admin/traders/${t.id}`} className="font-bold text-purple">كشف حساب</Link></td>
                  </tr>
                );
              })}
              {!traders?.length && <tr><td colSpan={7} className="p-8 text-center text-muted">ما في حسابات جملة بعد.</td></tr>}
            </tbody>
          </table>
        </Card>
        {staff.role === "owner" && (
          <Card title="فتح حساب جملة جديد" className="flex-[1_1_320px] border-2 border-purple">
            <p className="mb-3 text-sm text-muted">المالك بس بيعمل الحساب وبيسلّم التاجر الإيميل وكلمة السر. التاجر بيغيّرها أول دخول.</p>
            <ActionForm action={createTrader} label="إنشاء الحساب">
              <Field label="اسم المحل"><input name="shop" required className={inputCls} placeholder="مثال: سوبرماركت النور" /></Field>
              <Field label="اسم صاحب المحل"><input name="owner" className={inputCls} /></Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label="رقم الجوال"><input name="phone" dir="ltr" className={inputCls} /></Field>
                <Field label="المدينة"><input name="city" className={inputCls} /></Field>
              </div>
              <Field label="العنوان"><input name="address" className={inputCls} /></Field>
              <Field label="بريد الدخول"><input name="email" type="email" required dir="ltr" className={inputCls} /></Field>
              <Field label="كلمة سر مؤقتة (8 أحرف على الأقل)"><input name="password" required minLength={8} dir="ltr" className={inputCls} /></Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label="سقف الدين (₪)"><input name="limit" type="number" min={0} step="1" defaultValue={0} dir="ltr" className={inputCls} /></Field>
                <Field label="قائمة الأسعار"><select name="tier" className={inputCls}><option value="standard">جملة عادية</option><option value="vip">كبار التجار</option></select></Field>
              </div>
            </ActionForm>
          </Card>
        )}
      </div>
    </div>
  );
}

export default function TradersPage() {
  return (
    <div className="flex flex-col gap-6">
      <div><h1 className="font-display text-3xl font-extrabold text-navy">تجار الجملة</h1><p className="text-muted">حسابات التجار وأرصدتهم وأسعارهم الخاصة</p></div>
      <Suspense fallback={<p>...</p>}><Content /></Suspense>
    </div>
  );
}
