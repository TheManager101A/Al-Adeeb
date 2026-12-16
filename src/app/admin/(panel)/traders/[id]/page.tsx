import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { recordTraderPayment, resetTraderPassword, updateTrader } from "@/app/admin/modules";
import { ActionForm, Field, inputCls } from "@/components/admin/action-form";
import { Card, ChannelBadge, Stat, StatusBadge, money, td, th } from "@/components/admin/bits";
import { requireStaff } from "@/lib/auth";
import { createServerSupabase } from "@/lib/supabase/server";
import { fmtDateTime, withRunningBalance } from "@/lib/tz";

const KIND: Record<string, string> = { order: "طلبية / فاتورة", payment: "دفعة", adjust: "تسوية" };

async function Trader({ params }: { params: Promise<{ id: string }> }) {
  const staff = await requireStaff(["owner", "accountant"]);
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const db = await createServerSupabase();
  const [{ data: t }, { data: ledger }, { data: orders }] = await Promise.all([
    db.from("adeeb_traders").select("*").eq("id", id).maybeSingle(),
    db.from("adeeb_trader_ledger").select("id, kind, amount, note, created_at").eq("trader_id", id).order("created_at").limit(2000),
    db.from("adeeb_orders").select("id, number, channel, status, total, created_at").eq("trader_id", id).order("number", { ascending: false }).limit(30),
  ]);
  if (!t) notFound();
  const rows = withRunningBalance(ledger ?? []);
  const balance = rows.length ? rows[rows.length - 1].balance : 0;
  const owner = staff.role === "owner";
  return (
    <div className="flex flex-col gap-5">
      <Link href="/admin/traders" className="text-brand">← تجار الجملة</Link>
      <div><h1 className="font-display text-3xl font-extrabold text-navy">{t.shop_name}</h1><p className="text-muted">{[t.owner_name, t.governorate, t.city, t.village, t.phone].filter(Boolean).join(" · ")}</p>{t.id_number && <p className="text-sm text-muted">رقم الهوية: <span dir="ltr">{t.id_number}</span></p>}</div>
      <div className="grid gap-4 sm:grid-cols-3">
        <Stat label="الرصيد المستحق" value={money(balance)} hint={Number(t.credit_limit) > 0 ? `سقف الدين ${money(t.credit_limit)}` : "بدون سقف"} />
        <Stat label="قائمة الأسعار" value={t.price_tier === "vip" ? "كبار التجار" : "جملة عادية"} />
        <Stat label="الحالة" value={t.active ? "فعّال" : "موقوف"} hint={t.email} />
      </div>
      <div className="flex flex-wrap items-start gap-5">
        <div className="flex min-w-0 flex-[999_1_560px] flex-col gap-5">
          <Card title="كشف الحساب" className="overflow-x-auto">
            <table className="w-full min-w-[560px]">
              <thead><tr><th className={th}>التاريخ</th><th className={th}>النوع</th><th className={th}>البيان</th><th className={th}>المبلغ</th><th className={th}>الرصيد</th></tr></thead>
              <tbody>
                {[...rows].reverse().map((r) => (
                  <tr key={r.id} className="border-t border-line">
                    <td className={td}>{fmtDateTime(r.created_at)}</td><td className={td}>{KIND[r.kind] ?? r.kind}</td><td className={td}>{r.note ?? "—"}</td>
                    <td className={`${td} font-bold ${r.amount < 0 ? "text-green-700" : ""}`}>{money(r.amount)}</td><td className={`${td} font-bold`}>{money(r.balance)}</td>
                  </tr>
                ))}
                {!rows.length && <tr><td colSpan={5} className="p-6 text-center text-muted">ما في حركات بعد.</td></tr>}
              </tbody>
            </table>
          </Card>
          <Card title="آخر الطلبيات" className="overflow-x-auto">
            <table className="w-full min-w-[480px]">
              <thead><tr><th className={th}>الرقم</th><th className={th}>النوع</th><th className={th}>المبلغ</th><th className={th}>الحالة</th><th className={th}>التاريخ</th></tr></thead>
              <tbody>
                {(orders ?? []).map((o) => (
                  <tr key={o.id} className="border-t border-line">
                    <td className={td}><Link href={`/admin/orders/${o.id}`} className="font-bold text-brand">#{o.number}</Link></td>
                    <td className={td}><ChannelBadge channel={o.channel} /></td><td className={td}>{money(o.total)}</td>
                    <td className={td}><StatusBadge status={o.status} /></td><td className={td}>{fmtDateTime(o.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        </div>
        <div className="flex flex-[1_1_320px] flex-col gap-5">
          <Card title="تسجيل دفعة من التاجر">
            <ActionForm action={recordTraderPayment} label="تسجيل الدفعة">
              <input type="hidden" name="id" value={t.id} />
              <Field label="المبلغ (₪)"><input name="amount" type="number" min={0.01} step="0.01" required dir="ltr" className={inputCls} /></Field>
              <Field label="ملاحظة"><input name="note" placeholder="كاش / شيك رقم ..." className={inputCls} /></Field>
            </ActionForm>
          </Card>
          {owner && (
            <>
              <Card title="بيانات الحساب">
                <ActionForm action={updateTrader} label="حفظ">
                  <input type="hidden" name="id" value={t.id} />
                  <Field label="اسم المحل"><input name="shop" defaultValue={t.shop_name} required className={inputCls} /></Field>
                  <Field label="صاحب المحل"><input name="owner" defaultValue={t.owner_name ?? ""} className={inputCls} /></Field>
                  <div className="grid grid-cols-2 gap-3">
                    <Field label="الجوال"><input name="phone" defaultValue={t.phone ?? ""} dir="ltr" className={inputCls} /></Field>
                    <Field label="المدينة"><input name="city" defaultValue={t.city ?? ""} className={inputCls} /></Field>
                  </div>
                  <Field label="العنوان"><input name="address" defaultValue={t.address ?? ""} className={inputCls} /></Field>
                  <div className="grid grid-cols-2 gap-3">
                    <Field label="سقف الدين"><input name="limit" type="number" min={0} defaultValue={Number(t.credit_limit)} dir="ltr" className={inputCls} /></Field>
                    <Field label="الأسعار"><select name="tier" defaultValue={t.price_tier} className={inputCls}><option value="standard">جملة عادية</option><option value="vip">كبار التجار</option></select></Field>
                  </div>
                  <Field label="الحالة"><select name="active" defaultValue={String(t.active)} className={inputCls}><option value="true">فعّال</option><option value="false">موقوف</option></select></Field>
                  <Field label="ملاحظات"><textarea name="notes" rows={2} defaultValue={t.notes ?? ""} className={inputCls} /></Field>
                </ActionForm>
              </Card>
              <Card title="كلمة سر جديدة">
                <ActionForm action={resetTraderPassword} label="تعيين كلمة سر مؤقتة">
                  <input type="hidden" name="id" value={t.id} />
                  <Field label="كلمة السر المؤقتة"><input name="password" required minLength={8} dir="ltr" className={inputCls} /></Field>
                </ActionForm>
              </Card>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default function TraderPage({ params }: { params: Promise<{ id: string }> }) {
  return <Suspense fallback={<p>...</p>}><Trader params={params} /></Suspense>;
}
