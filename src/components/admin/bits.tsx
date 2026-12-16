export const STATUS_LABEL: Record<string, string> = {
  new: "جديد",
  confirmed: "مؤكد",
  preparing: "قيد التجهيز",
  out_for_delivery: "بالتوصيل",
  delivered: "تم التسليم",
  cancelled: "ملغي",
  returned: "مرتجع",
};

export const money = (v: number | string | null) =>
  `₪ ${new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 }).format(Number(v ?? 0))}`;

export function Card({ title, children, className = "" }: { title?: string; children: React.ReactNode; className?: string }) {
  return (
    <section className={`rounded-[20px] border border-line bg-white p-5 ${className}`}>
      {title && <h2 className="mb-4 font-display text-xl font-extrabold text-navy">{title}</h2>}
      {children}
    </section>
  );
}

export function Stat({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-[20px] border border-line bg-white p-5">
      <div className="text-[15px] text-muted">{label}</div>
      <div className="mt-1 font-display text-2xl font-extrabold text-navy">{value}</div>
      {hint && <div className="mt-1 text-sm text-muted">{hint}</div>}
    </div>
  );
}

export const CHANNEL_LABEL: Record<string, string> = { online: "مفرق أونلاين", wholesale: "جملة", pos: "كاشير" };
export function ChannelBadge({ channel }: { channel: string }) {
  const tone = channel === "wholesale" ? "bg-purple-soft text-purple" : channel === "online" ? "bg-pink-soft text-brand-deep" : "bg-mist text-navy";
  return <span className={`whitespace-nowrap rounded-full px-3 py-1 text-sm font-bold ${tone}`}>{CHANNEL_LABEL[channel] ?? channel}</span>;
}

export function StatusBadge({ status }: { status: string }) {
  const tone =
    status === "new" ? "bg-peach text-orange-deep" : status === "cancelled" || status === "returned" ? "bg-red-100 text-red-800" : status === "delivered" ? "bg-green-100 text-green-800" : "bg-purple-soft text-purple";
  return <span className={`whitespace-nowrap rounded-full px-3 py-1 text-sm font-bold ${tone}`}>{STATUS_LABEL[status] ?? status}</span>;
}

export const th = "px-3 py-2 text-start text-sm font-bold text-muted";
export const td = "px-3 py-3 align-middle";
