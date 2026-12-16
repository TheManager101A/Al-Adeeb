import Link from "next/link";
import { traderSignOut } from "@/app/wholesale/actions";
import type { Trader } from "@/lib/trader";
import { getTraderSummary } from "@/lib/wholesale";

const money = (v: number) => `₪ ${new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 }).format(v)}`;
const shortDate = (iso: string) =>
  new Intl.DateTimeFormat("ar-EG-u-nu-latn", { timeZone: "Asia/Jerusalem", day: "numeric", month: "short", year: "numeric" }).format(new Date(iso));

const TABS = [
  { href: "/wholesale", label: "طلبية جديدة" },
  { href: "/wholesale/orders", label: "طلبياتي" },
  { href: "/wholesale/statement", label: "كشف الحساب" },
];

function StatCard({ label, value, tone = "" }: { label: string; value: string; tone?: string }) {
  return (
    <div className="flex min-w-0 flex-col gap-1 rounded-2xl bg-white/10 px-4 py-3 ring-1 ring-white/15">
      <span className="text-[13px] leading-5 text-[#e7dcef]">{label}</span>
      <b className={`truncate font-display text-lg leading-7 sm:text-xl ${tone}`}>{value}</b>
    </div>
  );
}

/** Trader header: greeting and sign-out on one line, account figures in an even grid, then the portal tabs. */
export async function TraderBand({ trader, active }: { trader: Trader; active: string }) {
  const s = await getTraderSummary(trader.id);
  const overLimit = trader.creditLimit > 0 && s.balance > trader.creditLimit;
  return (
    <div className="bg-purple text-white">
      <div className="w-full px-4 pt-6 md:px-8 xl:px-12">
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
          <div className="flex min-w-0 flex-col gap-1">
            <span className="flex flex-wrap items-center gap-2 text-sm font-semibold text-cream">
              بوابة تجار الجملة
              {trader.tier === "vip" && <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-xs text-white">كبار التجار</span>}
            </span>
            <h1 className="truncate font-display text-2xl font-extrabold leading-tight sm:text-3xl">أهلًا، {trader.shopName}</h1>
            {(trader.ownerName || trader.city) && (
              <span className="text-sm text-[#e7dcef]">{[trader.ownerName, trader.city].filter(Boolean).join(" · ")}</span>
            )}
          </div>
          <form action={traderSignOut}>
            <button className="btn btn-light btn-sm">تسجيل الخروج</button>
          </form>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <StatCard label="الرصيد المستحق عليك" value={money(s.balance)} tone={overLimit ? "text-cream" : ""} />
          <StatCard label="سقف الدين" value={trader.creditLimit > 0 ? money(trader.creditLimit) : "بدون سقف"} />
          <StatCard label="طلبيات مفتوحة" value={String(s.openOrders)} />
          <StatCard label="آخر طلبية" value={s.lastOrder ? shortDate(s.lastOrder) : "—"} />
        </div>
        {overLimit && <p className="mt-3 rounded-xl bg-white/10 px-4 py-2 text-sm">رصيدك تجاوز سقف الدين. الإدارة بتتواصل معك قبل تأكيد الطلبيات الجديدة.</p>}

        <nav aria-label="بوابة الجملة" className="mt-6 flex gap-1 overflow-x-auto">
          {TABS.map((t) => (
            <Link
              key={t.href}
              href={t.href}
              aria-current={active === t.href ? "page" : undefined}
              className={`shrink-0 rounded-t-2xl px-4 py-3 text-[15px] font-semibold sm:px-6 sm:text-base ${active === t.href ? "bg-white text-navy" : "text-white hover:bg-white/10"}`}
            >
              {t.label}
            </Link>
          ))}
        </nav>
      </div>
    </div>
  );
}
