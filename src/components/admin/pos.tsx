"use client";

import Image from "next/image";
import { useEffect, useRef, useState, useTransition } from "react";
import { posLookup, posSale, type PosItem, type PosTrader } from "@/app/admin/actions";
import { money } from "./bits";

type Line = PosItem & { qty: number };
type Mode = "retail" | "wholesale";
type Pay = "cash" | "card" | "credit";
const PAY_LABEL: Record<Pay, string> = { cash: "نقدي", card: "بطاقة", credit: "آجل (على حساب التاجر)" };

export function Pos({ quick, traders }: { quick: PosItem[]; traders: PosTrader[] }) {
  const input = useRef<HTMLInputElement>(null);
  const [q, setQ] = useState("");
  const [lines, setLines] = useState<Line[]>([]);
  const [results, setResults] = useState<PosItem[]>([]);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [mode, setMode] = useState<Mode>("retail");
  const [traderId, setTraderId] = useState<string>("");
  const [payment, setPayment] = useState<Pay>("cash");
  const [discount, setDiscount] = useState(0);
  const [received, setReceived] = useState("");
  const [receipt, setReceipt] = useState<{ number: number; total: number; lines: Line[]; discount: number; payment: Pay; trader: string | null; mode: Mode; at: string } | null>(null);
  const [pending, start] = useTransition();

  useEffect(() => { input.current?.focus(); }, [receipt]);

  const trader = traders.find((t) => t.id === traderId) ?? null;
  /** Price shown and charged; the database applies the same rule when the sale is saved. */
  const priceOf = (i: PosItem) =>
    mode === "wholesale" ? (trader?.tier === "vip" ? (i.vip ?? i.wholesale ?? i.price) : (i.wholesale ?? i.price)) : i.price;
  const subtotal = lines.reduce((n, l) => n + priceOf(l) * l.qty, 0);
  const total = Math.max(0, subtotal - discount);
  const change = received ? Number(received) - total : null;

  function add(item: PosItem, n = 1) {
    setMsg(null);
    setLines((prev) => {
      const found = prev.find((l) => l.variantId === item.variantId);
      if (found) {
        if (found.qty + n > item.stock) { setMsg({ ok: false, text: `المتوفر ${item.stock} فقط` }); return prev; }
        return prev.map((l) => (l.variantId === item.variantId ? { ...l, qty: l.qty + n } : l));
      }
      if (item.stock < n) { setMsg({ ok: false, text: "نفد المخزون" }); return prev; }
      return [...prev, { ...item, qty: n }];
    });
    setResults([]);
    setQ("");
    input.current?.focus();
  }

  function submitSearch(e: React.FormEvent) {
    e.preventDefault();
    if (!q.trim()) return;
    start(async () => {
      const r = await posLookup(q);
      if (r.exact && r.items[0]) return add(r.items[0]);
      setResults(r.items);
      setMsg(r.items.length ? null : { ok: false, text: "ما لقيت صنف بهذا الباركود أو الاسم" });
    });
  }

  function checkout() {
    if (!lines.length) return;
    if (payment === "credit" && !traderId) return setMsg({ ok: false, text: "اختر التاجر للبيع الآجل" });
    start(async () => {
      const r = await posSale(lines.map((l) => ({ variantId: l.variantId, qty: l.qty })), payment, discount, mode, traderId || null);
      if (r.error || !r.number) return setMsg({ ok: false, text: r.error ?? "خطأ" });
      setReceipt({
        number: r.number, total: r.total ?? total, lines: lines.map((l) => ({ ...l, price: priceOf(l) })), discount, payment, mode,
        trader: trader?.name ?? null, at: new Date().toLocaleString("en-GB", { timeZone: "Asia/Jerusalem" }),
      });
      setLines([]); setDiscount(0); setReceived(""); setMsg(null);
      if (payment === "credit") setPayment("cash");
    });
  }

  if (receipt) {
    return (
      <div className="mx-auto flex max-w-md flex-col gap-4">
        <div id="receipt" className="rounded-[20px] bg-white p-6 text-[15px] shadow-sm print:shadow-none">
          <h2 className="text-center font-display text-2xl font-extrabold text-navy">معرض الأديب</h2>
          <p className="text-center text-muted">عالم التوفير · كوزمتكس ومواد تنظيف</p>
          <p className="mt-3 flex justify-between"><span>فاتورة #{receipt.number}</span><span dir="ltr">{receipt.at}</span></p>
          {receipt.trader && <p className="mt-1">التاجر: <b>{receipt.trader}</b>{receipt.mode === "wholesale" ? " · سعر جملة" : ""}</p>}
          <table className="mt-3 w-full">
            <tbody>
              {receipt.lines.map((l) => (
                <tr key={l.variantId} className="border-t border-line">
                  <td className="py-1.5">{l.name}<br /><span className="text-sm text-muted">{[l.size, l.color].filter(Boolean).join(" ")} · {money(l.price)} × {l.qty}</span></td>
                  <td className="py-1.5 text-end">{money(l.price * l.qty)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {receipt.discount > 0 && <p className="mt-2 flex justify-between"><span>خصم</span><span>- {money(receipt.discount)}</span></p>}
          <p className="mt-2 flex justify-between border-t border-ink pt-2 text-lg font-bold"><span>الإجمالي</span><span>{money(receipt.total)}</span></p>
          <p className="mt-1 text-muted">الدفع: {PAY_LABEL[receipt.payment]}</p>
          <p className="mt-4 text-center text-sm text-muted">شكراً لتسوّقكم من معرض الأديب</p>
        </div>
        <div className="flex gap-3 print:hidden">
          <button onClick={() => window.print()} className="btn btn-secondary flex-1">طباعة</button>
          <button onClick={() => setReceipt(null)} className="btn btn-primary flex-1">بيع جديد</button>
        </div>
      </div>
    );
  }

  const seg = (on: boolean, purple = false) =>
    `flex-1 rounded-xl py-2.5 font-semibold transition ${on ? (purple ? "bg-purple text-white" : "bg-white text-navy shadow-sm") : "text-muted"}`;

  return (
    <div className="flex flex-wrap items-start gap-5">
      <div className="flex min-w-0 flex-[999_1_520px] flex-col gap-4">
        <form onSubmit={submitSearch} className="flex items-center gap-3 rounded-[20px] border-2 border-brand bg-white p-3">
          <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="#e5007e" strokeWidth="1.8" aria-hidden="true"><path d="M3 5v14M6 5v14M10 5v14M13 5v14M17 5v14M21 5v14" /></svg>
          <input
            ref={input}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            autoFocus
            autoComplete="off"
            inputMode="search"
            placeholder="امسح الباركود أو اكتب اسم المنتج"
            aria-label="باركود أو اسم المنتج"
            className="min-w-0 flex-1 bg-transparent px-1 text-xl font-bold outline-none"
          />
          <button disabled={pending} className="btn btn-primary">إضافة</button>
        </form>
        {msg && <p role="status" className={`font-bold ${msg.ok ? "text-green-700" : "text-red-700"}`}>{msg.text}</p>}
        {results.length > 0 && (
          <ul className="grid gap-2 rounded-[20px] bg-white p-3 shadow-sm sm:grid-cols-2">
            {results.map((r) => (
              <li key={r.variantId}>
                <button onClick={() => add(r)} className="flex w-full items-center justify-between rounded-xl border-2 border-line px-3 py-2.5 text-start hover:border-brand">
                  <span><strong>{r.name}</strong><br /><span className="text-sm text-muted">{[r.size, r.color].filter(Boolean).join(" · ")} · مخزون {r.stock}</span></span>
                  <span className="font-bold text-navy">{money(priceOf(r))}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
        {quick.length > 0 && (
          <div className="grid grid-cols-[repeat(auto-fill,minmax(132px,1fr))] gap-3">
            {quick.map((p) => (
              <button key={p.variantId} onClick={() => add(p)} className="flex flex-col gap-1.5 rounded-2xl border border-line bg-white p-2 text-start transition hover:border-brand">
                <div className="relative aspect-square w-full overflow-hidden rounded-xl bg-mist">
                  {p.image && <Image src={p.image} alt="" fill sizes="140px" className="object-cover" />}
                </div>
                <span className="text-sm font-semibold leading-5">{p.name}{p.size ? ` · ${p.size}` : ""}</span>
                <b className="text-[15px] text-brand">{money(priceOf(p))}</b>
              </button>
            ))}
          </div>
        )}
      </div>

      <aside className="flex flex-[1_1_360px] flex-col gap-3 rounded-[20px] bg-white p-5 shadow-sm">
        <h2 className="font-display text-xl font-extrabold text-navy">الفاتورة</h2>
        <div role="group" aria-label="نوع السعر" className="flex gap-1 rounded-2xl bg-mist p-1">
          <button aria-pressed={mode === "retail"} onClick={() => setMode("retail")} className={seg(mode === "retail")}>سعر مفرق</button>
          <button aria-pressed={mode === "wholesale"} onClick={() => setMode("wholesale")} className={seg(mode === "wholesale", true)}>سعر جملة</button>
        </div>
        <label className="flex flex-col gap-1 text-sm font-semibold">التاجر {mode === "wholesale" ? "" : "(اختياري)"}
          <select value={traderId} onChange={(e) => setTraderId(e.target.value)} className="min-h-11 rounded-xl border-2 border-line bg-white px-3 text-base">
            <option value="">زبون عادي</option>
            {traders.map((t) => <option key={t.id} value={t.id}>{t.name}{t.tier === "vip" ? " (كبار التجار)" : ""}</option>)}
          </select>
        </label>

        <div className="min-h-40">
          {lines.length === 0 ? (
            <p className="py-10 text-center text-muted">امسح أول صنف لتبدأ الفاتورة</p>
          ) : (
            <ul>
              {lines.map((l) => (
                <li key={l.variantId} className="flex items-center gap-2.5 border-b border-line py-2.5">
                  <div className="min-w-0 flex-1"><strong className="block truncate">{l.name}</strong><span className="text-[13px] text-muted">{[l.size, l.barcode].filter(Boolean).join(" · ")} · {money(priceOf(l))}</span></div>
                  <div className="flex items-center rounded-xl border border-line" dir="ltr">
                    <button aria-label="نقصان" onClick={() => setLines((p) => p.flatMap((x) => x.variantId === l.variantId ? (x.qty > 1 ? [{ ...x, qty: x.qty - 1 }] : []) : [x]))} className="h-9 w-9 text-lg font-bold">−</button>
                    <span className="w-8 text-center font-bold">{l.qty}</span>
                    <button aria-label="زيادة" onClick={() => add(l)} className="h-9 w-9 text-lg font-bold">+</button>
                  </div>
                  {mode === "wholesale" && l.pack > 1 && (
                    <button onClick={() => add(l, l.pack)} className="rounded-lg bg-purple-soft px-2 py-1 text-xs font-semibold text-purple" aria-label={`زيادة كرتونة ${l.name}`}>+كرتونة</button>
                  )}
                  <b className="w-20 text-end">{money(priceOf(l) * l.qty)}</b>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="flex justify-between"><span>المجموع</span><strong>{money(subtotal)}</strong></div>
        <label className="flex items-center justify-between gap-3">خصم (₪)
          <input type="number" min="0" step="0.5" value={discount || ""} onChange={(e) => setDiscount(Math.min(subtotal, Math.max(0, Number(e.target.value))))} dir="ltr" className="w-28 rounded-lg border-2 border-line px-2 py-1.5 text-end" />
        </label>
        <div className="flex items-center justify-between rounded-2xl bg-navy px-4 py-3 text-white"><span>المطلوب</span><b className="font-display text-3xl text-yellow">{money(total)}</b></div>
        <div className="grid grid-cols-3 gap-2">
          {(["cash", "card", "credit"] as const).map((p) => (
            <button key={p} aria-pressed={payment === p} disabled={p === "credit" && !traderId} onClick={() => setPayment(p)}
              className={`rounded-xl border-2 py-2.5 text-sm font-bold disabled:opacity-40 ${payment === p ? "border-navy bg-navy text-white" : "border-line"}`}>
              {p === "credit" ? "آجل" : PAY_LABEL[p]}
            </button>
          ))}
        </div>
        {payment === "cash" && (
          <label className="flex items-center justify-between gap-3">المبلغ المستلم
            <input type="number" min="0" value={received} onChange={(e) => setReceived(e.target.value)} dir="ltr" className="w-28 rounded-lg border-2 border-line px-2 py-1.5 text-end" />
          </label>
        )}
        {payment === "cash" && change !== null && change >= 0 && <p className="flex justify-between text-lg"><span>الباقي للزبون</span><strong className="text-navy">{money(change)}</strong></p>}
        <button disabled={!lines.length || pending} onClick={checkout} className="btn btn-primary btn-lg btn-block">
          {pending ? "..." : "إتمام البيع"}
        </button>
        {lines.length > 0 && <button onClick={() => { setLines([]); setDiscount(0); }} className="btn btn-soft btn-sm">إلغاء الفاتورة</button>}
      </aside>
    </div>
  );
}
