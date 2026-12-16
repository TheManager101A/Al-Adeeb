import Link from "next/link";
import { Card, ChannelBadge, Stat, StatusBadge, money, td, th } from "@/components/admin/bits";
import { requireStaff } from "@/lib/auth";
import { createServerSupabase } from "@/lib/supabase/server";

type Dash = {
  sales_total: number; sales_pos: number; sales_online: number; sales_wholesale: number; orders_count: number;
  new_wholesale: number; new_online: number; traders_owe: number;
  low_stock: { name_ar: string; size: string | null; stock: number; low_stock_at: number }[];
  week: { day: string; retail: number | null; wholesale: number | null }[];
  by_category: { category: string; amount: number }[];
};

const BAR_COLORS = ["bg-purple", "bg-brand", "bg-orange", "bg-navy", "bg-yellow", "bg-muted"];

export default async function Dashboard() {
  await requireStaff(["owner", "accountant"]);
  const db = await createServerSupabase();
  const [{ data }, recent, apps] = await Promise.all([
    db.rpc("adeeb_dashboard_today"),
    db.from("adeeb_orders").select("id, number, customer_name, total, status, channel").order("created_at", { ascending: false }).limit(8),
    db.from("adeeb_trader_applications").select("id", { count: "exact", head: true }).eq("status", "pending"),
  ]);
  const d = (data ?? {}) as Partial<Dash>;
  const week = d.week ?? [];
  const peak = Math.max(1, ...week.map((w) => Number(w.retail ?? 0) + Number(w.wholesale ?? 0)));
  const cats = d.by_category ?? [];
  const catTotal = cats.reduce((n, c) => n + Number(c.amount), 0) || 1;
  const low = d.low_stock ?? [];
  const today = new Intl.DateTimeFormat("ar-EG-u-nu-latn", { timeZone: "Asia/Jerusalem", dateStyle: "full" }).format(new Date());

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><h1 className="font-display text-3xl font-extrabold text-navy">لوحة التحكم</h1><p className="text-muted">{today} · ملخص اليوم</p></div>
        <div className="flex gap-2"><Link href="/admin/pos" className="btn btn-primary">فتح نقطة البيع</Link><Link href="/admin/products/new" className="btn btn-secondary">+ إضافة بضاعة</Link></div>
      </div>
      {(apps.count ?? 0) > 0 && (
        <Link href="/admin/traders" className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-purple-soft px-5 py-4 font-bold text-purple">
          <span>في {apps.count} طلب حساب تاجر جديد بانتظار مراجعتك</span><span>مراجعة الطلبات ←</span>
        </Link>
      )}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="مبيعات اليوم" value={money(d.sales_total ?? 0)} hint={`كاشير ${money(d.sales_pos ?? 0)} · أونلاين ${money(d.sales_online ?? 0)} · جملة ${money(d.sales_wholesale ?? 0)}`} />
        <Stat label="طلبيات جملة جديدة" value={String(d.new_wholesale ?? 0)} hint="بانتظار التأكيد" />
        <Stat label="طلبات أونلاين جديدة" value={String(d.new_online ?? 0)} hint="بانتظار التأكيد" />
        <Stat label="ديون التجار" value={money(d.traders_owe ?? 0)} hint={`${low.length} صنف قارب يخلص`} />
      </div>
      <div className="flex flex-wrap gap-5">
        <Card title="المبيعات آخر 7 أيام" className="min-w-0 flex-[2_1_520px]">
          {week.length ? (
            <>
              <div className="flex h-48 items-end gap-3" role="img" aria-label="أعمدة المبيعات اليومية مفرق وجملة">
                {week.map((w) => {
                  const r = Number(w.retail ?? 0), ws = Number(w.wholesale ?? 0);
                  return (
                    <div key={w.day} className="flex flex-1 flex-col items-center gap-1.5">
                      <div className="flex w-full flex-1 items-end gap-1">
                        <div title={`مفرق ${money(r)}`} className="flex-1 rounded-t-md bg-brand" style={{ height: `${(r / peak) * 100}%` }} />
                        <div title={`جملة ${money(ws)}`} className="flex-1 rounded-t-md bg-purple" style={{ height: `${(ws / peak) * 100}%` }} />
                      </div>
                      <span className="text-xs text-muted">{new Intl.DateTimeFormat("ar-EG-u-nu-latn", { weekday: "short" }).format(new Date(w.day))}</span>
                    </div>
                  );
                })}
              </div>
              <div className="mt-3 flex gap-4 text-sm"><span className="flex items-center gap-1.5"><i className="h-3 w-3 rounded bg-brand" />مفرق (متجر + كاشير)</span><span className="flex items-center gap-1.5"><i className="h-3 w-3 rounded bg-purple" />جملة</span></div>
            </>
          ) : <p className="py-10 text-center text-muted">ما في مبيعات بآخر أسبوع لسا.</p>}
        </Card>
        <Card title="مبيعات اليوم حسب القسم" className="flex-[1_1_300px]">
          <ul className="flex flex-col gap-3.5 text-sm">
            {cats.map((c, i) => (
              <li key={c.category}>
                <div className="flex justify-between"><span>{c.category}</span><b>{Math.round((Number(c.amount) / catTotal) * 100)}%</b></div>
                <div className="mt-1.5 h-2.5 rounded-full bg-mist"><div className={`h-full rounded-full ${BAR_COLORS[i % BAR_COLORS.length]}`} style={{ width: `${(Number(c.amount) / catTotal) * 100}%` }} /></div>
              </li>
            ))}
            {!cats.length && <li className="py-6 text-center text-muted">ما في مبيعات اليوم لسا.</li>}
          </ul>
        </Card>
      </div>
      <div className="flex flex-wrap gap-5">
        <Card title="آخر الطلبات" className="min-w-0 flex-[2_1_520px] overflow-x-auto">
          <table className="w-full min-w-[520px]">
            <thead><tr><th className={th}>#</th><th className={th}>الزبون / التاجر</th><th className={th}>النوع</th><th className={th}>المبلغ</th><th className={th}>الحالة</th></tr></thead>
            <tbody>
              {(recent.data ?? []).map((o) => (
                <tr key={o.id} className="border-t border-line">
                  <td className={td}><Link className="font-bold text-brand" href={`/admin/orders/${o.id}`}>#{o.number}</Link></td>
                  <td className={td}>{o.customer_name}</td>
                  <td className={td}><ChannelBadge channel={o.channel} /></td>
                  <td className={`${td} font-bold`}>{money(o.total)}</td>
                  <td className={td}><StatusBadge status={o.status} /></td>
                </tr>
              ))}
              {!recent.data?.length && <tr><td colSpan={5} className="py-6 text-center text-muted">ما في طلبات لسا</td></tr>}
            </tbody>
          </table>
        </Card>
        <Card title="تنبيهات المخزون" className="flex-[1_1_300px]">
          <ul className="flex flex-col gap-2.5">
            {low.map((v, i) => (
              <li key={i} className="flex justify-between gap-2 text-[15px]">
                <span>{v.name_ar}{v.size ? ` · ${v.size}` : ""}</span>
                <span className={`whitespace-nowrap rounded-full px-2.5 py-0.5 text-sm font-bold ${v.stock === 0 ? "bg-red-100 text-red-800" : "bg-peach text-orange-deep"}`}>باقي {v.stock}</span>
              </li>
            ))}
            {!low.length && <li className="py-6 text-center text-muted">كل الأصناف بمخزون كافي</li>}
          </ul>
          <Link href="/admin/purchases/new" className="btn btn-dark btn-block mt-4">فاتورة شراء جديدة</Link>
        </Card>
      </div>
    </div>
  );
}
