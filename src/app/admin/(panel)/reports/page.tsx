import Link from "next/link";
import { Suspense } from "react";
import { recordExpense } from "@/app/admin/modules";
import { ActionForm, Field, inputCls } from "@/components/admin/action-form";
import { Card, Stat, money, td, th } from "@/components/admin/bits";
import { requireStaff } from "@/lib/auth";
import { createServerSupabase } from "@/lib/supabase/server";

type Report = {
  sales_online: number; sales_wholesale: number; sales_pos: number; sales_total: number; cogs: number; expenses: number;
  returns: number; orders_count: number; traders_owe: number;
  top_items: { product_name: string; size: string | null; qty: number; amount: number }[];
  by_category: { category: string; amount: number }[];
};

const fmt = (d: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jerusalem" }).format(d);
const RANGES: Record<string, { label: string; from: () => Date }> = {
  today: { label: "اليوم", from: () => new Date() },
  week: { label: "آخر 7 أيام", from: () => new Date(Date.now() - 6 * 864e5) },
  month: { label: "هذا الشهر", from: () => { const d = new Date(); d.setDate(1); return d; } },
  "90": { label: "آخر 90 يوم", from: () => new Date(Date.now() - 89 * 864e5) },
  year: { label: "هذه السنة", from: () => new Date(new Date().getFullYear(), 0, 1) },
};

function Row({ label, value, tone = "", strong = false }: { label: string; value: string; tone?: string; strong?: boolean }) {
  return <div className={`flex justify-between border-b border-line py-2.5 ${strong ? "text-lg font-bold" : ""}`}><span>{label}</span><b className={tone}>{value}</b></div>;
}

async function Content({ sp }: { sp: Promise<{ range?: string }> }) {
  await requireStaff(["owner", "accountant"]);
  const { range } = await sp;
  const key = range && RANGES[range] ? range : "month";
  const from = fmt(RANGES[key].from()), to = fmt(new Date());
  const db = await createServerSupabase();
  const [{ data }, { data: suppliers }, { data: cats }] = await Promise.all([
    db.rpc("adeeb_report", { p_from: from, p_to: to }),
    db.rpc("adeeb_supplier_balances"),
    db.from("adeeb_expense_categories").select("id, name").order("name"),
  ]);
  const r = (data ?? {}) as Partial<Report>;
  const sales = Number(r.sales_total ?? 0), cogs = Number(r.cogs ?? 0), exp = Number(r.expenses ?? 0);
  const net = sales - cogs - exp;
  const weOwe = ((suppliers ?? []) as { balance: number }[]).reduce((n, s) => n + Math.max(0, Number(s.balance)), 0);
  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap gap-2">
        {Object.entries(RANGES).map(([k, v]) => (
          <Link key={k} href={`/admin/reports?range=${k}`} className={`rounded-xl px-4 py-2 ${key === k ? "bg-navy font-semibold text-white" : "border border-line bg-white"}`}>{v.label}</Link>
        ))}
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="إجمالي المبيعات" value={money(sales)} hint={`مفرق ${money(Number(r.sales_online ?? 0) + Number(r.sales_pos ?? 0))} · جملة ${money(r.sales_wholesale ?? 0)}`} />
        <Stat label="تكلفة البضاعة المباعة" value={money(cogs)} hint={sales ? `هامش ${Math.round(((sales - cogs) / sales) * 100)}%` : undefined} />
        <Stat label="المصاريف" value={money(exp)} />
        <Stat label="صافي الربح" value={money(net)} hint={`${r.orders_count ?? 0} طلب وفاتورة`} />
      </div>
      <div className="flex flex-wrap items-start gap-5">
        <Card title="الأرباح والخسائر" className="flex-[1_1_340px]">
          <Row label="مبيعات المتجر أونلاين" value={money(r.sales_online ?? 0)} />
          <Row label="مبيعات الكاشير" value={money(r.sales_pos ?? 0)} />
          <Row label="مبيعات الجملة" value={money(r.sales_wholesale ?? 0)} />
          <Row label="تكلفة البضاعة" value={`− ${money(cogs)}`} tone="text-red-700" />
          <Row label="المصاريف التشغيلية" value={`− ${money(exp)}`} tone="text-red-700" />
          <Row label="صافي الربح" value={money(net)} tone={net >= 0 ? "text-green-700" : "text-red-700"} strong />
          <p className="mt-2 text-sm text-muted">المرتجعات بهالفترة: {money(r.returns ?? 0)}</p>
        </Card>
        <Card title="الذمم" className="flex-[1_1_340px]">
          <Row label="لنا عند تجار الجملة" value={money(r.traders_owe ?? 0)} tone="text-purple" />
          <Row label="علينا للموردين" value={money(weOwe)} tone="text-red-700" />
          <div className="mt-3 flex gap-3 text-sm"><Link href="/admin/traders" className="font-bold text-purple">التجار ←</Link><Link href="/admin/suppliers" className="font-bold text-brand">الموردون ←</Link></div>
        </Card>
        <Card title="تسجيل مصروف" className="flex-[1_1_300px]">
          <ActionForm action={recordExpense} label="حفظ المصروف">
            <Field label="البند"><select name="category" className={inputCls}>{(cats ?? []).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="المبلغ (₪)"><input name="amount" type="number" min={0.01} step="0.01" required dir="ltr" className={inputCls} /></Field>
              <Field label="التاريخ"><input name="date" type="date" defaultValue={to} dir="ltr" className={inputCls} /></Field>
            </div>
            <Field label="ملاحظة"><input name="note" className={inputCls} /></Field>
          </ActionForm>
        </Card>
      </div>
      <div className="flex flex-wrap items-start gap-5">
        <Card title="الأكثر مبيعاً" className="min-w-0 flex-[2_1_480px] overflow-x-auto">
          <table className="w-full min-w-[420px]"><thead><tr><th className={th}>المنتج</th><th className={th}>الكمية</th><th className={th}>الإيراد</th></tr></thead>
            <tbody>
              {(r.top_items ?? []).map((t, i) => <tr key={i} className="border-t border-line"><td className={td}>{t.product_name}{t.size ? ` · ${t.size}` : ""}</td><td className={td}>{t.qty}</td><td className={td}>{money(t.amount)}</td></tr>)}
              {!r.top_items?.length && <tr><td colSpan={3} className="p-6 text-center text-muted">لا بيانات بهالفترة</td></tr>}
            </tbody>
          </table>
        </Card>
        <Card title="المبيعات حسب القسم" className="flex-[1_1_300px]">
          <ul className="flex flex-col gap-2.5">
            {(r.by_category ?? []).map((c) => <li key={c.category} className="flex justify-between"><span>{c.category}</span><b>{money(c.amount)}</b></li>)}
            {!r.by_category?.length && <li className="py-6 text-center text-muted">لا بيانات</li>}
          </ul>
        </Card>
      </div>
    </div>
  );
}

export default function ReportsPage({ searchParams }: { searchParams: Promise<{ range?: string }> }) {
  return (
    <div className="flex flex-col gap-6">
      <div><h1 className="font-display text-3xl font-extrabold text-navy">التقارير والمحاسبة</h1><p className="text-muted">المبيعات بتنحسب من الطلبات المؤكدة وفواتير الكاشير، بدون الملغي والمرتجع.</p></div>
      <Suspense fallback={<p>...</p>}><Content sp={searchParams} /></Suspense>
    </div>
  );
}
