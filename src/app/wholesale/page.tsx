import type { Metadata } from "next";
import { Suspense } from "react";
import { StoreShell } from "@/components/store/shell";
import { WholesaleOrderTable } from "@/components/wholesale/order-table";
import { TraderBand } from "@/components/wholesale/shell";
import { createServerSupabase } from "@/lib/supabase/server";
import { requireTrader } from "@/lib/trader";
import { getWholesaleCatalog } from "@/lib/wholesale";

export const metadata: Metadata = { title: "بوابة الجملة | معرض الأديب", robots: { index: false } };

async function Content() {
  const trader = await requireTrader();
  const db = await createServerSupabase();
  const [items, cats] = await Promise.all([
    getWholesaleCatalog(),
    db.from("adeeb_categories").select("id, name_ar").eq("active", true).order("sort"),
  ]);
  const used = new Set(items.map((i) => i.categoryId));
  return (
    <>
      <TraderBand trader={trader} active="/wholesale" />
      <section className="mx-auto max-w-[1320px] px-4 py-8 md:px-6">
        {items.length ? (
          <WholesaleOrderTable items={items} categories={(cats.data ?? []).filter((c) => used.has(c.id)).map((c) => ({ id: c.id, name: c.name_ar }))} />
        ) : (
          <p className="rounded-2xl bg-mist p-8 text-center text-lg text-muted">ما في أصناف بأسعار جملة حالياً. تواصل مع الإدارة.</p>
        )}
      </section>
    </>
  );
}

export default function WholesalePage() {
  return (
    <StoreShell>
      <Suspense fallback={<div className="h-96 bg-purple-soft" />}><Content /></Suspense>
    </StoreShell>
  );
}
