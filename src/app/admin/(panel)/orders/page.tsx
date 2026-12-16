import Link from "next/link";
import { Card, ChannelBadge, StatusBadge, money, td, th } from "@/components/admin/bits";
import { requireStaff } from "@/lib/auth";
import { createServerSupabase } from "@/lib/supabase/server";

const STATUS_TABS: [string, string][] = [["", "الكل"], ["new", "بانتظار التأكيد"], ["preparing", "قيد التجهيز"], ["out_for_delivery", "مع المندوب"], ["delivered", "تم التسليم"], ["cancelled", "ملغي"]];
const CHANNELS: [string, string][] = [["", "كل الأنواع"], ["wholesale", "جملة"], ["online", "مفرق أونلاين"], ["pos", "كاشير"]];

export default async function OrdersPage({ searchParams }: { searchParams: Promise<{ status?: string; channel?: string; q?: string }> }) {
  await requireStaff(["owner", "accountant"]);
  const sp = await searchParams;
  const status = STATUS_TABS.some(([k]) => k === sp.status) ? sp.status ?? "" : "";
  const channel = CHANNELS.some(([k]) => k === sp.channel) ? sp.channel ?? "" : "";
  const term = (sp.q ?? "").replace(/[%_,()]/g, " ").trim().slice(0, 40);
  const db = await createServerSupabase();
  let query = db
    .from("adeeb_orders")
    .select("id, number, customer_name, customer_phone, city, total, status, channel, payment_method, created_at")
    .order("created_at", { ascending: false })
    .limit(200);
  if (status) query = query.eq("status", status);
  if (channel) query = query.eq("channel", channel);
  if (term) query = /^\d+$/.test(term) ? query.or(`number.eq.${term},customer_phone.ilike.%${term}%`) : query.ilike("customer_name", `%${term}%`);
  const { data } = await query;
  const href = (s: string, c: string) => `/admin/orders?${new URLSearchParams({ ...(s && { status: s }), ...(c && { channel: c }), ...(term && { q: term }) })}`;
  return (
    <div className="flex flex-col gap-5">
      <div><h1 className="font-display text-3xl font-extrabold text-navy">الطلبات</h1><p className="text-muted">طلبات المتجر وطلبيات تجار الجملة وفواتير الكاشير في مكان واحد</p></div>
      <div className="flex flex-wrap gap-2">
        {STATUS_TABS.map(([k, l]) => (
          <Link key={k} href={href(k, channel)} className={`rounded-xl px-4 py-2 text-[15px] ${status === k ? "bg-navy font-semibold text-white" : "border border-line bg-white"}`}>{l}</Link>
        ))}
      </div>
      <Card className="overflow-x-auto p-0">
        <form className="flex flex-wrap gap-2 border-b border-line p-3">
          {status && <input type="hidden" name="status" value={status} />}
          <input name="q" defaultValue={term} placeholder="رقم الطلب، اسم، رقم جوال" aria-label="بحث بالطلبات" className="min-h-11 min-w-0 flex-1 rounded-xl bg-mist px-4 outline-none" />
          <select name="channel" defaultValue={channel} aria-label="نوع الطلب" className="min-h-11 rounded-xl border border-line bg-white px-3">
            {CHANNELS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
          </select>
          <button className="btn btn-dark btn-sm">عرض</button>
        </form>
        <table className="w-full min-w-[760px]">
          <thead><tr className="bg-mist"><th className={th}>#</th><th className={th}>الزبون / التاجر</th><th className={th}>النوع</th><th className={th}>المدينة</th><th className={th}>المجموع</th><th className={th}>الحالة</th><th className={th}>التاريخ</th></tr></thead>
          <tbody>
            {(data ?? []).map((o) => (
              <tr key={o.id} className="border-t border-line">
                <td className={td}><Link className="font-bold text-brand" href={`/admin/orders/${o.id}`}>#{o.number}</Link></td>
                <td className={td}><b className="block">{o.customer_name}</b><span dir="ltr" className="text-sm text-muted">{o.customer_phone !== "-" ? o.customer_phone : ""}</span></td>
                <td className={td}><ChannelBadge channel={o.channel} /></td>
                <td className={td}>{o.city ?? "—"}</td>
                <td className={`${td} font-bold`}>{money(o.total)}</td>
                <td className={td}><StatusBadge status={o.status} /></td>
                <td className={td} dir="ltr">{new Date(o.created_at).toLocaleString("en-GB", { timeZone: "Asia/Jerusalem", dateStyle: "short", timeStyle: "short" })}</td>
              </tr>
            ))}
            {!data?.length && <tr><td colSpan={7} className="py-8 text-center text-muted">ما في طلبات بهذا الفلتر</td></tr>}
          </tbody>
        </table>
      </Card>
    </div>
  );
}
