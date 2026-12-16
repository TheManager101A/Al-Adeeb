"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getTrader } from "@/lib/trader";
import { createServerSupabase } from "@/lib/supabase/server";
import { passwordChangeError } from "@/lib/auth-errors";

export type WState = { error?: string; ok?: string; number?: number; total?: number };

export async function traderSignIn(_p: WState, fd: FormData): Promise<WState> {
  const email = String(fd.get("email") ?? "").trim().toLowerCase();
  const password = String(fd.get("password") ?? "");
  if (!email || !password) return { error: "اكتب الإيميل وكلمة السر" };
  const db = await createServerSupabase();
  const { error } = await db.auth.signInWithPassword({ email, password });
  if (error) return { error: "الإيميل أو كلمة السر غير صحيحة" };
  const trader = await getTrader();
  if (!trader) {
    await db.auth.signOut();
    return { error: "هذا الحساب مش حساب جملة. تواصل مع الإدارة لفتح حساب لمحلك." };
  }
  redirect(trader.mustChangePassword ? "/wholesale/password" : "/wholesale");
}

export async function traderSignOut() {
  const db = await createServerSupabase();
  await db.auth.signOut();
  redirect("/account");
}

export async function changeTraderPassword(_p: WState, fd: FormData): Promise<WState> {
  const password = String(fd.get("password") ?? "");
  const confirm = String(fd.get("confirm") ?? "");
  if (password.length < 10) return { error: "كلمة السر لازم 10 أحرف أو أكثر" };
  if (!/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) return { error: "لازم تحتوي أحرف وأرقام" };
  if (password !== confirm) return { error: "كلمتا السر غير متطابقتين" };
  const trader = await getTrader();
  if (!trader) redirect("/wholesale/login");
  const db = await createServerSupabase();
  const { error } = await db.auth.updateUser({ password });
  if (error) return { error: passwordChangeError(error) };
  await db.rpc("adeeb_mark_password_changed");
  redirect("/wholesale");
}

const ERR: Record<string, string> = {
  invalid_items: "اختر صنف واحد على الأقل",
  invalid_qty: "عدد الكراتين غير صحيح",
  variant_unavailable: "أحد الأصناف لم يعد متوفراً، حدّث الصفحة",
  invalid_note: "الملاحظة طويلة كثير",
  forbidden: "انتهت جلستك، سجّل دخولك من جديد",
};

export async function placeWholesaleOrder(items: { variantId: string; cartons: number }[], note: string): Promise<WState> {
  const trader = await getTrader();
  if (!trader) return { error: ERR.forbidden };
  const clean = items.filter((i) => Number.isInteger(i.cartons) && i.cartons > 0).map((i) => ({ variant_id: i.variantId, cartons: i.cartons }));
  if (!clean.length) return { error: ERR.invalid_items };
  const db = await createServerSupabase();
  const { data, error } = await db.rpc("adeeb_place_wholesale_order", { p_items: clean, p_note: note.slice(0, 1000) });
  if (error || !data?.[0]) {
    const m = error?.message ?? "";
    if (m.startsWith("out_of_stock")) return { error: `الكمية المطلوبة من "${m.split(":")[1] ?? "صنف"}" مش متوفرة حالياً` };
    const k = Object.keys(ERR).find((x) => m.includes(x));
    return { error: k ? ERR[k] : "ما قدرت أرسل الطلبية، جرّب مرة ثانية" };
  }
  revalidatePath("/wholesale", "layout");
  return { ok: "وصلت طلبيتك للإدارة", number: Number(data[0].order_number), total: Number(data[0].order_total) };
}
