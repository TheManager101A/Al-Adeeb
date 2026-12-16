import { createServerSupabase } from "@/lib/supabase/server";

export type WholesaleItem = {
  variantId: string;
  productId: string;
  name: string;
  nameEn: string | null;
  size: string | null;
  barcode: string | null;
  categoryId: string | null;
  image: string | null;
  packSize: number;
  unitPrice: number;
  retailPrice: number;
  stock: number;
};

type Row = {
  variant_id: string; product_id: string; name_ar: string; name_en: string | null; size: string | null; barcode: string | null;
  category_id: string | null; image_url: string | null; pack_size: number; unit_price: number; retail_price: number; stock: number;
};

/** The signed-in trader's catalogue at their own price tier (the database picks the tier). */
export async function getWholesaleCatalog(): Promise<WholesaleItem[]> {
  const db = await createServerSupabase();
  const { data } = await db.rpc("adeeb_wholesale_catalog");
  return ((data ?? []) as Row[]).map((r) => ({
    variantId: r.variant_id, productId: r.product_id, name: r.name_ar, nameEn: r.name_en, size: r.size, barcode: r.barcode,
    categoryId: r.category_id, image: r.image_url, packSize: r.pack_size, unitPrice: Number(r.unit_price),
    retailPrice: Number(r.retail_price), stock: r.stock,
  }));
}

export async function getTraderSummary(traderId: string) {
  const db = await createServerSupabase();
  const [bal, open, last] = await Promise.all([
    db.rpc("adeeb_trader_balance", { p_trader: traderId }),
    db.from("adeeb_orders").select("id", { count: "exact", head: true }).eq("trader_id", traderId).in("status", ["new", "confirmed", "preparing", "out_for_delivery"]),
    db.from("adeeb_orders").select("created_at").eq("trader_id", traderId).order("created_at", { ascending: false }).limit(1),
  ]);
  return { balance: Number(bal.data ?? 0), openOrders: open.count ?? 0, lastOrder: last.data?.[0]?.created_at ?? null };
}
