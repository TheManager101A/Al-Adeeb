import { cacheLife } from "next/cache";
import { createPublicClient } from "@/lib/supabase/public";

export type DeliveryZone = { id: string; name: string; fee: number };
export type StoreSettings = {
  zones: DeliveryZone[];
  freeOver: number;
  whatsapp: string;
  phone: string;
  address: string;
  hours: string;
  announcement: string;
  privacy: string;
  refund: string;
};
export type Banner = { id: string; placement: "hero" | "promo"; title: string | null; image: string; href: string | null };

const text = (v: unknown) => (typeof v === "string" ? v : v == null ? "" : String(v));

export function parseZones(v: unknown): DeliveryZone[] {
  if (!Array.isArray(v)) return [];
  return v
    .map((z) => ({ id: text(z?.id), name: text(z?.name), fee: Number(z?.fee) || 0 }))
    .filter((z) => z.id && z.name);
}

export async function getStoreSettings(): Promise<StoreSettings> {
  "use cache";
  cacheLife("minutes");
  const db = createPublicClient();
  const empty: StoreSettings = { zones: [], freeOver: 0, whatsapp: "", phone: "", address: "", hours: "", announcement: "", privacy: "", refund: "" };
  if (!db) return empty;
  const { data } = await db.from("adeeb_settings").select("key, value");
  const s = Object.fromEntries((data ?? []).map((r) => [r.key, r.value]));
  return {
    zones: parseZones(s.delivery_zones),
    freeOver: Number(s.free_delivery_over) || 0,
    whatsapp: text(s.whatsapp).replace(/\D/g, ""),
    phone: text(s.store_phone),
    address: text(s.store_address),
    hours: text(s.opening_hours),
    announcement: text(s.announcement),
    privacy: text(s.privacy_policy),
    refund: text(s.refund_policy),
  };
}

export async function getBanners(): Promise<Banner[]> {
  "use cache";
  cacheLife("minutes");
  const db = createPublicClient();
  if (!db) return [];
  const { data } = await db.from("adeeb_banners").select("id, placement, title_ar, image_url, link_url").eq("active", true).order("sort");
  return (data ?? []).map((b) => ({ id: b.id, placement: b.placement, title: b.title_ar, image: b.image_url, href: b.link_url }));
}
