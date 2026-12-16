import type { Metadata } from "next";
import { Suspense } from "react";
import { StoreShell } from "@/components/store/shell";
import { TraderBand } from "@/components/wholesale/shell";
import { createServerSupabase } from "@/lib/supabase/server";
import { requireTrader } from "@/lib/trader";
import { fmtDateTime } from "@/lib/tz";

export const metadata: Metadata = { title: "طلبياتي | معرض الأديب", robots: { index: false } };

const STATUS: Record<string, [string, string]> = {
  new: ["بانتظار التأكيد", "bg-peach text-orange-deep"], confirmed: ["مؤكدة", "bg-purple-soft text-purple"], preparing: ["قيد التجهيز", "bg-[#e6eefb] text-[#1d4e9e]"],
  out_for_delivery: ["مع المندوب", "bg-yellow-soft text-navy"], delivered: ["تم التسليم", "bg-[#e3f5ec] text-[#0f7a4a]"], cancelled: ["ملغية", "bg-[#fde7e7] text-[#a61b1b]"], returned: ["مرتجعة", "bg-[#fde7e7] text-[#a61b1b]"],
};
const money = (v: number) => `₪ ${new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 }).format(v)}`;

async function Content() {
  const trader = await requireTrader();
  const db = await createServerSupabase();
  const { data } = await db
    .from("adeeb_orders")
    .select("id, number, channel, status, total, note, created_at, items:adeeb_order_items(product_name, size, qty, cartons, unit_price)")
    .eq("trader_id", trader.id)
    .order("number", { ascending: false })
    .limit(50);
  const orders = (data ?? []) as unknown as { id: string; number: number; channel: string; status: string; total: number; note: string | null; created_at: string; items: { product_name: string; size: string | null; qty: number; cartons: number | null; unit_price: number }[] }[];
  return (
    <>
      <TraderBand trader={trader} active="/wholesale/orders" />
      <section className="mx-auto flex max-w-[1320px] flex-col gap-4 px-4 py-8 md:px-6">
        {orders.map((o) => {
          const st = STATUS[o.status] ?? [o.status, "bg-mist"];
          return (
            <details key={o.id} className="rounded-[18px] border border-line bg-white p-4 open:shadow-sm">
              <summary className="flex cursor-pointer list-none flex-wrap items-center gap-x-6 gap-y-2">
                <b className="font-display text-lg">#{o.number}</b>
                <span className={`rounded-full px-3 py-1 text-sm font-semibold ${st[1]}`}>{st[0]}</span>
                <span className="text-muted">{o.channel === "pos" ? "فاتورة من المحل" : "طلبية أونلاين"}</span>
                <span className="text-muted">{fmtDateTime(o.created_at)}</span>
                <b className="ms-auto">{money(Number(o.total))}</b>
              </summary>
              <ul className="mt-3 flex flex-col gap-1.5 border-t border-line pt-3 text-[15px]">
                {o.items.map((i, k) => (
                  <li key={k} className="flex justify-between gap-4">
                    <span>{i.product_name}{i.size ? ` · ${i.size}` : ""} — {i.cartons ? `${i.cartons} كرتونة (${i.qty} حبة)` : `${i.qty} حبة`}</span>
                    <b>{money(i.qty * Number(i.unit_price))}</b>
                  </li>
                ))}
              </ul>
              {o.note && <p className="mt-2 rounded-xl bg-mist p-3 text-sm">ملاحظتك: {o.note}</p>}
            </details>
          );
        })}
        {!orders.length && <p className="rounded-2xl bg-mist p-8 text-center text-muted">ما عندك طلبيات بعد.</p>}
      </section>
    </>
  );
}

export default function TraderOrdersPage() {
  return (
    <StoreShell>
      <Suspense fallback={<div className="h-96 bg-purple-soft" />}><Content /></Suspense>
    </StoreShell>
  );
}
