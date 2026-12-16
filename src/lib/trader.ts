import { redirect } from "next/navigation";
import { cache } from "react";
import { createServerSupabase } from "@/lib/supabase/server";

export type Trader = {
  id: string;
  email: string;
  shopName: string;
  ownerName: string | null;
  phone: string | null;
  city: string | null;
  tier: "standard" | "vip";
  creditLimit: number;
  mustChangePassword: boolean;
};

/** Signed-in wholesale trader, or null. Verified against the auth server. */
export const getTrader = cache(async (): Promise<Trader | null> => {
  const db = await createServerSupabase();
  const { data: auth } = await db.auth.getUser();
  if (!auth.user) return null;
  const { data } = await db
    .from("adeeb_traders")
    .select("id, email, shop_name, owner_name, phone, city, price_tier, credit_limit, active, must_change_password")
    .eq("auth_user_id", auth.user.id)
    .maybeSingle();
  if (!data || !data.active) return null;
  return {
    id: data.id, email: data.email, shopName: data.shop_name, ownerName: data.owner_name, phone: data.phone, city: data.city,
    tier: data.price_tier, creditLimit: Number(data.credit_limit), mustChangePassword: data.must_change_password,
  };
});

export async function requireTrader(): Promise<Trader> {
  const t = await getTrader();
  if (!t) redirect("/wholesale/login");
  if (t.mustChangePassword) redirect("/wholesale/password");
  return t;
}
