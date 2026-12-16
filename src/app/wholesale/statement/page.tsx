import type { Metadata } from "next";
import { Suspense } from "react";
import { StoreShell } from "@/components/store/shell";
import { TraderBand } from "@/components/wholesale/shell";
import { createServerSupabase } from "@/lib/supabase/server";
import { requireTrader } from "@/lib/trader";
import { fmtDateTime, withRunningBalance } from "@/lib/tz";

export const metadata: Metadata = { title: "كشف الحساب | معرض الأديب", robots: { index: false } };
const money = (v: number) => `₪ ${new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 }).format(v)}`;
const KIND: Record<string, string> = { order: "طلبية", payment: "دفعة", adjust: "تسوية" };

async function Content() {
  const trader = await requireTrader();
  const db = await createServerSupabase();
  const { data } = await db.from("adeeb_trader_ledger").select("id, kind, amount, note, created_at").eq("trader_id", trader.id).order("created_at").limit(1000);
  const rows = withRunningBalance(data ?? []).reverse();
  return (
    <>
      <TraderBand trader={trader} active="/wholesale/statement" />
      <section className="mx-auto max-w-[1320px] px-4 py-8 md:px-6">
        <div className="overflow-x-auto rounded-[18px] border border-line">
          <table className="w-full min-w-[640px] border-separate border-spacing-0 text-[15px]">
            <thead>
              <tr className="bg-mist text-sm text-muted">
                <th scope="col" className="w-[24%] border-b border-line px-4 py-3 text-start font-semibold">التاريخ</th>
                <th scope="col" className="w-[14%] border-b border-line px-4 py-3 text-start font-semibold">النوع</th>
                <th scope="col" className="w-[30%] border-b border-line px-4 py-3 text-start font-semibold">البيان</th>
                <th scope="col" className="w-[16%] border-b border-line px-4 py-3 text-start font-semibold">المبلغ</th>
                <th scope="col" className="w-[16%] border-b border-line px-4 py-3 text-start font-semibold">الرصيد</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td className="border-b border-line px-4 py-3">{fmtDateTime(r.created_at)}</td>
                  <td className="border-b border-line px-4 py-3">{KIND[r.kind] ?? r.kind}</td>
                  <td className="border-b border-line px-4 py-3">{r.note ?? "—"}</td>
                  <td className={`border-b border-line px-4 py-3 font-bold ${r.amount < 0 ? "text-[#0f7a4a]" : "text-navy"}`}>{money(r.amount)}</td>
                  <td className="border-b border-line px-4 py-3 font-bold">{money(r.balance)}</td>
                </tr>
              ))}
              {!rows.length && <tr><td colSpan={5} className="px-4 py-10 text-center text-muted">ما في حركات على حسابك بعد.</td></tr>}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-sm text-muted">المبالغ الموجبة عليك (بضاعة)، والسالبة دفعات منك.</p>
      </section>
    </>
  );
}

export default function StatementPage() {
  return (
    <StoreShell>
      <Suspense fallback={<div className="h-96 bg-purple-soft" />}><Content /></Suspense>
    </StoreShell>
  );
}
