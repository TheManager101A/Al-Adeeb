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

/* ---------- new trader applications (no account needed) ---------- */
export type ApplyState = { error?: string; number?: number; values?: Record<string, string> };

const APPLY_ERR: Record<string, string> = {
  invalid_name: "اكتب الاسم الرباعي كامل (الاسم، اسم الأب، اسم الجد، اسم العائلة)",
  invalid_id_number: "رقم الهوية لازم يكون 9 أرقام",
  invalid_phone: "اكتب رقم جوال صحيح",
  invalid_governorate: "اختر المحافظة",
  invalid_city: "اكتب المدينة أو البلدة",
  too_long: "أحد الحقول طويل كثير",
  already_pending: "في طلب سابق بنفس رقم الهوية قيد المراجعة. انتظر رد الإدارة.",
  already_trader: "رقم الهوية هذا إله حساب تاجر. ادخل بحسابك أو تواصل مع الإدارة.",
  busy: "في ضغط على الطلبات، جرّب بعد شوي.",
};

export async function submitTraderApplication(_p: ApplyState, fd: FormData): Promise<ApplyState> {
  const keys = ["first", "father", "grandfather", "family", "id_number", "phone", "shop", "governorate", "city", "village", "address", "notes"];
  const v = Object.fromEntries(keys.map((k) => [k, String(fd.get(k) ?? "").trim()]));
  if (fd.get("consent") !== "on") return { error: "لازم توافق على استخدام معلوماتك لفتح الحساب", values: v };
  const db = await createServerSupabase();
  const { data, error } = await db.rpc("adeeb_submit_trader_application", {
    p_first: v.first, p_father: v.father, p_grandfather: v.grandfather, p_family: v.family, p_id_number: v.id_number,
    p_phone: v.phone, p_shop: v.shop, p_governorate: v.governorate, p_city: v.city, p_village: v.village,
    p_address: v.address, p_notes: v.notes,
  });
  if (error) {
    const k = Object.keys(APPLY_ERR).find((x) => error.message.includes(x));
    return { error: k ? APPLY_ERR[k] : "ما قدرت أرسل الطلب، جرّب مرة ثانية", values: v };
  }
  return { number: Number(data) };
}

export type StatusState = { error?: string; status?: string; note?: string | null };
export async function checkApplication(_p: StatusState, fd: FormData): Promise<StatusState> {
  const num = Number(String(fd.get("number") ?? "").replace(/\D/g, ""));
  const idn = String(fd.get("id_number") ?? "");
  if (!num || !idn) return { error: "اكتب رقم الطلب ورقم الهوية" };
  const db = await createServerSupabase();
  const { data } = await db.rpc("adeeb_application_status", { p_number: num, p_id_number: idn });
  const row = data?.[0];
  if (!row) return { error: "ما لقينا طلب بهالرقم ورقم الهوية" };
  return { status: row.status, note: row.decision_note };
}
