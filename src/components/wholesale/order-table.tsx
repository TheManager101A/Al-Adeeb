"use client";

import Image from "next/image";
import { useEffect, useMemo, useState, useTransition } from "react";
import { placeWholesaleOrder, type WState } from "@/app/wholesale/actions";
import type { WholesaleItem } from "@/lib/wholesale";

const money = (v: number) => `₪ ${new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 }).format(v)}`;
const KEY = "adeeb-wholesale-draft";

function loadDraft(): Record<string, number> {
  try {
    const raw = localStorage.getItem(KEY);
    const v = raw ? JSON.parse(raw) : {};
    return v && typeof v === "object" ? v : {};
  } catch {
    return {};
  }
}

export function WholesaleOrderTable({ items, categories }: { items: WholesaleItem[]; categories: { id: string; name: string }[] }) {
  const [qty, setQty] = useState<Record<string, number>>({});
  // eslint-disable-next-line react-hooks/set-state-in-effect -- restore the saved draft after hydration
  useEffect(() => setQty(loadDraft()), []);
  const [cat, setCat] = useState<string>("all");
  const [q, setQ] = useState("");
  const [onlyPicked, setOnlyPicked] = useState(false);
  const [note, setNote] = useState("");
  const [result, setResult] = useState<WState | null>(null);
  const [pending, start] = useTransition();

  const save = (next: Record<string, number>) => {
    setQty(next);
    try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* private mode */ }
  };
  const set = (id: string, n: number) => {
    const next = { ...qty };
    if (n > 0) next[id] = Math.min(1000, n); else delete next[id];
    save(next);
  };

  const shown = useMemo(() => {
    const term = q.trim().toLowerCase();
    return items.filter((i) =>
      (cat === "all" || i.categoryId === cat) &&
      (!onlyPicked || (qty[i.variantId] ?? 0) > 0) &&
      (!term || i.name.toLowerCase().includes(term) || (i.nameEn ?? "").toLowerCase().includes(term) || i.barcode === term),
    );
  }, [items, cat, q, onlyPicked, qty]);

  const picked = items.filter((i) => (qty[i.variantId] ?? 0) > 0);
  const cartons = picked.reduce((n, i) => n + qty[i.variantId], 0);
  const pieces = picked.reduce((n, i) => n + qty[i.variantId] * i.packSize, 0);
  const total = picked.reduce((n, i) => n + qty[i.variantId] * i.packSize * i.unitPrice, 0);

  function submit() {
    setResult(null);
    start(async () => {
      const r = await placeWholesaleOrder(picked.map((i) => ({ variantId: i.variantId, cartons: qty[i.variantId] })), note);
      setResult(r);
      if (r.number) { save({}); setNote(""); }
    });
  }

  const pill = (on: boolean) => `rounded-full px-4 py-2 text-sm font-semibold transition ${on ? "bg-navy text-white" : "bg-mist text-navy hover:bg-purple-soft"}`;

  return (
    <div className="flex flex-wrap items-start gap-6">
      <div className="min-w-0 flex-[999_1_620px]">
        <div className="mb-4 flex flex-wrap items-center gap-2.5">
          <label className="flex min-h-12 w-full items-center gap-2 rounded-2xl bg-mist px-4 sm:w-auto sm:flex-[1_1_260px]">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true" className="text-muted"><circle cx="11" cy="11" r="7" /><path d="M20 20l-4-4" /></svg>
            <span className="sr-only">بحث</span>
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="ابحث بالاسم أو امسح الباركود…" className="min-w-0 flex-1 bg-transparent outline-none" />
          </label>
          <button type="button" className={pill(cat === "all")} onClick={() => setCat("all")}>الكل</button>
          {categories.map((c) => (
            <button key={c.id} type="button" className={pill(cat === c.id)} onClick={() => setCat(c.id)}>{c.name}</button>
          ))}
          <label className="flex items-center gap-2 text-sm font-semibold">
            <input type="checkbox" checked={onlyPicked} onChange={(e) => setOnlyPicked(e.target.checked)} className="h-4 w-4 accent-[#652583]" />
            المختار فقط
          </label>
        </div>

        {/* Phones: one card per product */}
        <ul className="flex flex-col gap-3 md:hidden">
          {shown.map((i) => {
            const n = qty[i.variantId] ?? 0;
            const maxCartons = Math.floor(i.stock / i.packSize);
            return (
              <li key={i.variantId} className={`flex gap-3 rounded-2xl border p-3 ${n ? "border-purple bg-purple-soft/60" : "border-line bg-white"}`}>
                <div className="relative h-20 w-16 shrink-0 overflow-hidden rounded-xl bg-mist">
                  {i.image && <Image src={i.image} alt="" fill sizes="64px" className="object-cover" />}
                </div>
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <b className="leading-snug">{i.name}{i.size ? ` · ${i.size}` : ""}</b>
                  <span className="text-sm text-muted">{money(i.unitPrice)} للحبة · كرتونة {i.packSize} حبة</span>
                  <div className="mt-1 flex items-center justify-between gap-2">
                    <div dir="ltr" className="inline-flex items-center rounded-xl border border-line bg-white">
                      <button type="button" aria-label={`إنقاص ${i.name}`} disabled={!n} onClick={() => set(i.variantId, n - 1)} className="h-11 w-11 text-lg disabled:opacity-30">−</button>
                      <span className="w-8 text-center font-bold">{n}</span>
                      <button type="button" aria-label={`زيادة ${i.name}`} disabled={n >= maxCartons} onClick={() => set(i.variantId, n + 1)} className="h-11 w-11 text-lg disabled:opacity-30">+</button>
                    </div>
                    <b className={n ? "text-navy" : "text-muted"}>{maxCartons < 1 ? "غير متوفر" : money(n * i.packSize * i.unitPrice)}</b>
                  </div>
                </div>
              </li>
            );
          })}
          {!shown.length && <li className="rounded-2xl bg-mist p-8 text-center text-muted">ما في أصناف بهذا البحث.</li>}
        </ul>

        <div className="hidden overflow-x-auto rounded-[18px] border border-line bg-white md:block">
          <table className="w-full min-w-[720px] border-separate border-spacing-0 text-[15px]">
            <thead>
              <tr className="bg-mist text-start text-sm text-muted">
                <th scope="col" className="w-[40%] border-b border-line px-4 py-3 text-start font-semibold">المنتج</th>
                <th scope="col" className="w-[12%] border-b border-line px-4 py-3 text-start font-semibold">الكرتونة</th>
                <th scope="col" className="w-[14%] border-b border-line px-4 py-3 text-start font-semibold">سعر الحبة (جملة)</th>
                <th scope="col" className="w-[18%] border-b border-line px-4 py-3 text-start font-semibold">عدد الكراتين</th>
                <th scope="col" className="w-[16%] border-b border-line px-4 py-3 text-start font-semibold">المجموع</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((i) => {
                const n = qty[i.variantId] ?? 0;
                const maxCartons = Math.floor(i.stock / i.packSize);
                return (
                  <tr key={i.variantId} className={n ? "bg-purple-soft/50" : ""}>
                    <td className="border-b border-line px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="relative h-14 w-12 shrink-0 overflow-hidden rounded-lg bg-mist">
                          {i.image && <Image src={i.image} alt="" fill sizes="48px" className="object-cover" />}
                        </div>
                        <div>
                          <b className="block">{i.name}{i.size ? ` · ${i.size}` : ""}</b>
                          <span className="text-[13px] text-muted">سعر المفرق {money(i.retailPrice)}{maxCartons < 1 ? " · غير متوفر حالياً" : ""}</span>
                        </div>
                      </div>
                    </td>
                    <td className="border-b border-line px-4 py-3">{i.packSize} حبة</td>
                    <td className="border-b border-line px-4 py-3 font-bold">{money(i.unitPrice)}</td>
                    <td className="border-b border-line px-4 py-3">
                      <div dir="ltr" className="inline-flex items-center rounded-xl border border-line bg-white">
                        <button type="button" aria-label={`إنقاص ${i.name}`} disabled={!n} onClick={() => set(i.variantId, n - 1)} className="h-11 w-10 text-lg disabled:opacity-30">−</button>
                        <input aria-label={`عدد كراتين ${i.name}`} inputMode="numeric" value={n || ""} placeholder="0" onChange={(e) => set(i.variantId, Math.min(maxCartons, Number(e.target.value.replace(/\D/g, "")) || 0))} className="h-11 w-12 text-center font-bold outline-none" />
                        <button type="button" aria-label={`زيادة ${i.name}`} disabled={n >= maxCartons} onClick={() => set(i.variantId, n + 1)} className="h-11 w-10 text-lg disabled:opacity-30">+</button>
                      </div>
                    </td>
                    <td className={`border-b border-line px-4 py-3 font-bold ${n ? "text-navy" : "text-muted"}`}>{money(n * i.packSize * i.unitPrice)}</td>
                  </tr>
                );
              })}
              {!shown.length && (
                <tr><td colSpan={5} className="px-4 py-10 text-center text-muted">ما في أصناف بهذا البحث.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <aside className="flex w-full flex-[1_1_300px] flex-col gap-3 rounded-[22px] bg-navy p-5 text-white md:sticky md:top-4 md:w-auto md:p-6">
        <h2 className="font-display text-xl font-bold">طلبيتك</h2>
        <div className="flex justify-between text-[15px] text-[#d9d6e6]"><span>عدد الأصناف</span><b className="text-white">{picked.length}</b></div>
        <div className="flex justify-between text-[15px] text-[#d9d6e6]"><span>عدد الكراتين</span><b className="text-white">{cartons}</b></div>
        <div className="flex justify-between text-[15px] text-[#d9d6e6]"><span>عدد الحبات</span><b className="text-white">{pieces}</b></div>
        <div className="flex justify-between border-t border-navy-2 pt-3 text-xl"><b>الإجمالي</b><b className="font-display text-cream">{money(total)}</b></div>
        <label className="flex flex-col gap-1.5 text-sm text-[#d9d6e6]">ملاحظة للإدارة
          <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={3} maxLength={1000} className="rounded-xl bg-white p-3 text-[15px] text-navy outline-none" />
        </label>
        <button type="button" disabled={pending || !picked.length} onClick={submit} className="btn btn-yellow btn-lg">
          {pending ? "جاري الإرسال…" : "إرسال الطلبية للإدارة"}
        </button>
        {result?.error && <p role="alert" className="rounded-xl bg-red-50 p-3 font-bold text-red-700">{result.error}</p>}
        {result?.number && (
          <p role="status" className="rounded-xl bg-green-50 p-3 font-bold text-green-800">
            وصلت طلبيتك رقم #{result.number} بقيمة {money(result.total ?? 0)}. بتقدر تتابعها من «طلبياتي».
          </p>
        )}
        <p className="text-sm leading-6 text-[#d9d6e6]">المسودة محفوظة على جهازك لحد ما ترسلها. الطلبية بتنحجز من المخزون وبتنحسب على حسابك بعد تأكيد الإدارة.</p>
      </aside>
    </div>
  );
}
