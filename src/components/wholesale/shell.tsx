import Link from "next/link";
import { traderSignOut } from "@/app/wholesale/actions";
import type { Trader } from "@/lib/trader";
import { getTraderSummary } from "@/lib/wholesale";
import { fmtDateTime } from "@/lib/tz";

const money = (v: number) => `₪ ${new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 }).format(v)}`;
const TABS = [
  { href: "/wholesale", label: "طلبية جديدة" },
  { href: "/wholesale/orders", label: "طلبياتي" },
  { href: "/wholesale/statement", label: "كشف الحساب" },
];

export async function TraderBand({ trader, active }: { trader: Trader; active: string }) {
  const s = await getTraderSummary(trader.id);
  return (
    <div className="bg-purple text-white">
      <div className="mx-auto flex max-w-[1320px] flex-wrap items-center justify-between gap-4 px-4 py-6 md:px-6">
        <div>
          <p className="text-sm font-semibold text-cream">بوابة تجار الجملة{trader.tier === "vip" ? " · كبار التجار" : ""}</p>
          <h1 className="font-display text-2xl font-extrabold sm:text-3xl">أهلًا، {trader.shopName}</h1>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <div className="rounded-2xl bg-white/15 px-3.5 py-2"><span className="text-[13px] text-[#eadcf2]">طلبيات مفتوحة</span><b className="block font-display text-xl">{s.openOrders}</b></div>
          <div className="rounded-2xl bg-white/15 px-3.5 py-2"><span className="text-[13px] text-[#eadcf2]">الرصيد المستحق عليك</span><b className="block font-display text-xl">{money(s.balance)}</b></div>
          {trader.creditLimit > 0 && <div className="rounded-2xl bg-white/15 px-3.5 py-2"><span className="text-[13px] text-[#eadcf2]">سقف الدين</span><b className="block font-display text-xl">{money(trader.creditLimit)}</b></div>}
          <div className="rounded-2xl bg-white/15 px-3.5 py-2"><span className="text-[13px] text-[#eadcf2]">آخر طلبية</span><b className="block font-display text-base">{s.lastOrder ? fmtDateTime(s.lastOrder) : "—"}</b></div>
          <form action={traderSignOut} className="self-center"><button className="btn btn-light btn-sm">خروج</button></form>
        </div>
      </div>
      <nav aria-label="بوابة الجملة" className="mx-auto flex max-w-[1320px] flex-wrap gap-1 px-4 md:px-6">
        {TABS.map((t) => (
          <Link key={t.href} href={t.href} aria-current={active === t.href ? "page" : undefined}
            className={`rounded-t-2xl px-3.5 py-3 text-[15px] font-semibold sm:px-5 sm:text-base ${active === t.href ? "bg-white text-navy" : "text-white hover:bg-white/10"}`}>
            {t.label}
          </Link>
        ))}
      </nav>
    </div>
  );
}
