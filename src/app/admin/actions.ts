"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { parseVariantRows } from "@/lib/variant-rows";
import { getStaff } from "@/lib/auth";
import { createServerSupabase } from "@/lib/supabase/server";

export type FormState = { error?: string; ok?: string };

export async function signIn(_p: FormState, fd: FormData): Promise<FormState> {
  const email = String(fd.get("email") ?? "").trim().toLowerCase();
  const password = String(fd.get("password") ?? "");
  if (!email || !password) return { error: "اكتب الإيميل وكلمة السر" };
  const db = await createServerSupabase();
  const { error } = await db.auth.signInWithPassword({ email, password });
  if (error) return { error: "الإيميل أو كلمة السر غير صحيحة" };
  const staff = await getStaff();
  if (!staff) {
    await db.auth.signOut();
    return { error: "هذا الحساب ما إله صلاحية دخول للإدارة" };
  }
  redirect(staff.mustChangePassword ? "/admin/change-password" : staff.role === "cashier" ? "/admin/pos" : "/admin");
}

export async function signOut() {
  const db = await createServerSupabase();
  await db.auth.signOut();
  redirect("/admin/login");
}

export async function changePassword(_p: FormState, fd: FormData): Promise<FormState> {
  const password = String(fd.get("password") ?? "");
  const confirm = String(fd.get("confirm") ?? "");
  if (password.length < 10) return { error: "كلمة السر لازم 10 أحرف أو أكثر" };
  if (!/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) return { error: "لازم تحتوي أحرف وأرقام" };
  if (password === "123456789") return { error: "اختر كلمة سر غير الافتراضية" };
  if (password !== confirm) return { error: "كلمتا السر غير متطابقتين" };
  const staff = await getStaff();
  if (!staff) redirect("/admin/login");
  const db = await createServerSupabase();
  const { error } = await db.auth.updateUser({ password });
  if (error) return { error: "ما قدرت أغيّر كلمة السر: " + error.message };
  const { error: markErr } = await db.rpc("adeeb_mark_password_changed");
  if (markErr) return { error: "تغيّرت كلمة السر لكن ما انحفظت الحالة: " + markErr.message };
  redirect(staff.role === "cashier" ? "/admin/pos" : "/admin");
}

export async function setOrderStatus(fd: FormData) {
  const staff = await getStaff();
  if (!staff || !["owner", "accountant"].includes(staff.role)) redirect("/admin");
  const id = String(fd.get("id"));
  const status = String(fd.get("status"));
  const db = await createServerSupabase();
  await db.rpc("adeeb_set_order_status", { p_order: id, p_status: status });
  revalidatePath("/admin/orders");
  revalidatePath(`/admin/orders/${id}`);
}

export async function setProductStatus(fd: FormData) {
  const staff = await getStaff();
  if (staff?.role !== "owner") redirect("/admin");
  const db = await createServerSupabase();
  await db.from("adeeb_products").update({ status: String(fd.get("status")), updated_at: new Date().toISOString() }).eq("id", String(fd.get("id")));
  revalidatePath("/admin/products");
}

export async function updateVariant(fd: FormData) {
  const staff = await getStaff();
  if (staff?.role !== "owner") redirect("/admin");
  const price = Number(fd.get("price"));
  const sale = String(fd.get("sale_price") ?? "").trim();
  const wholesale = String(fd.get("wholesale_price") ?? "").trim();
  const vip = String(fd.get("wholesale_vip_price") ?? "").trim();
  const stock = Number(fd.get("stock"));
  const pack = Number(fd.get("pack_size") || 1);
  const barcode = String(fd.get("barcode") ?? "").trim();
  if (!(price >= 0) || !Number.isInteger(stock) || stock < 0 || !Number.isInteger(pack) || pack < 1) return;
  const id = String(fd.get("id"));
  const db = await createServerSupabase();
  await db
    .from("adeeb_variants")
    .update({ price, sale_price: sale === "" ? null : Number(sale), stock, pack_size: pack, barcode: barcode || null })
    .eq("id", id);
  await db.rpc("adeeb_save_variant_prices", {
    p_variant: id,
    p_wholesale: wholesale === "" ? null : Number(wholesale),
    p_vip: vip === "" ? null : Number(vip),
    p_cost: null,
  });
  revalidatePath(`/admin/products/${String(fd.get("product_id"))}`);
}

export async function createProduct(_p: FormState, fd: FormData): Promise<FormState> {
  const staff = await getStaff();
  if (staff?.role !== "owner") redirect("/admin");
  const name = String(fd.get("name_ar") ?? "").trim();
  const nameEn = String(fd.get("name_en") ?? "").trim();
  const slug = String(fd.get("slug") ?? "").trim().toLowerCase();
  const category = String(fd.get("category_id") ?? "");
  const price = Number(fd.get("price"));
  const saleRaw = String(fd.get("sale_price") ?? "").trim();
  const wholesaleRaw = String(fd.get("wholesale_price") ?? "").trim();
  const vipRaw = String(fd.get("wholesale_vip_price") ?? "").trim();
  const costRaw = String(fd.get("cost") ?? "").trim();
  const pack = Number(fd.get("pack_size") || 1);
  const images = String(fd.get("images") ?? "").split("\n").map((s) => s.trim()).filter(Boolean);
  if (!name) return { error: "اكتب اسم المنتج" };
  if (slug && !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) return { error: "الرابط (slug) بالإنجليزي وأرقام وشرطات فقط" };
  if (!(price > 0)) return { error: "اكتب سعر المفرق" };
  if (!Number.isInteger(pack) || pack < 1) return { error: "عدد الحبات بالكرتونة لازم يكون رقم صحيح" };
  if (wholesaleRaw && !(Number(wholesaleRaw) > 0)) return { error: "سعر الجملة غير صحيح" };
  const parsed = parseVariantRows(fd);
  if (parsed.error) return { error: parsed.error };
  if (images.some((u) => !/^https:\/\//.test(u))) return { error: "روابط الصور لازم تبدأ بـ https://" };

  const db = await createServerSupabase();
  const { data: product, error } = await db
    .from("adeeb_products")
    .insert({
      name_ar: name, name_en: nameEn || null, slug: slug || `p-${randomUUID().slice(0, 8)}`, category_id: category || null,
      description_ar: String(fd.get("description") ?? "") || null, brand: String(fd.get("brand") ?? "").trim() || null,
      status: fd.get("publish") === "on" ? "published" : "draft", is_new: fd.get("is_new") === "on",
      show_retail: fd.get("show_retail") === "on", show_wholesale: fd.get("show_wholesale") === "on",
    })
    .select("id")
    .single();
  if (error || !product) return { error: error?.code === "23505" ? "هذا الرابط مستخدم لمنتج آخر" : "ما قدرت أحفظ المنتج" };

  const { data: made, error: vErr } = await db.from("adeeb_variants").insert(
    parsed.rows.map((r) => ({ product_id: product.id, size: r.size, color: r.color, barcode: r.barcode, price, sale_price: saleRaw ? Number(saleRaw) : null, stock: r.qty, pack_size: pack })),
  ).select("id");
  if (vErr || !made) {
    await db.from("adeeb_products").delete().eq("id", product.id);
    return { error: vErr?.code === "23505" ? "أحد الباركودات مستخدم لصنف ثاني" : "ما قدرت أحفظ الخيارات" };
  }
  await Promise.all(made.map((v) => db.rpc("adeeb_save_variant_prices", {
    p_variant: v.id,
    p_wholesale: wholesaleRaw ? Number(wholesaleRaw) : null,
    p_vip: vipRaw ? Number(vipRaw) : null,
    p_cost: costRaw ? Number(costRaw) : 0,
  })));
  if (images.length) await db.from("adeeb_product_images").insert(images.map((url, sort) => ({ product_id: product.id, url, sort })));
  revalidatePath("/admin/products");
  redirect(`/admin/products/${product.id}`);
}

export type PosItem = {
  variantId: string; name: string; size: string | null; color: string | null; price: number;
  wholesale: number | null; vip: number | null; stock: number; barcode: string | null; image: string | null; pack: number;
};

type CatalogRow = {
  variant_id: string; name_ar: string; size: string | null; barcode: string | null; image_url: string | null;
  price: number; wholesale_price: number | null; wholesale_vip_price: number | null; pack_size: number; stock: number;
};

const toPos = (v: CatalogRow): PosItem => ({
  variantId: v.variant_id, name: v.name_ar, size: v.size, color: null, price: Number(v.price),
  wholesale: v.wholesale_price === null ? null : Number(v.wholesale_price), vip: v.wholesale_vip_price === null ? null : Number(v.wholesale_vip_price),
  stock: v.stock, barcode: v.barcode, image: v.image_url, pack: v.pack_size,
});

/** Barcode scan (exact match) or name search for the POS. Prices come from a function so cashiers never read cost prices. */
export async function posLookup(query: string): Promise<{ exact: boolean; items: PosItem[] }> {
  const staff = await getStaff();
  if (!staff || !["owner", "cashier"].includes(staff.role)) return { exact: false, items: [] };
  const q = query.trim().slice(0, 80);
  if (!q) return { exact: false, items: [] };
  const db = await createServerSupabase();
  const { data } = await db.rpc("adeeb_pos_catalog");
  const rows = (data ?? []) as CatalogRow[];
  const exact = rows.filter((r) => r.barcode === q);
  if (exact.length) return { exact: true, items: exact.slice(0, 1).map(toPos) };
  const term = q.toLowerCase();
  return { exact: false, items: rows.filter((r) => r.name_ar.toLowerCase().includes(term)).slice(0, 30).map(toPos) };
}

/** Quick-pick tiles for the POS screen. */
export async function posQuickItems(): Promise<PosItem[]> {
  const staff = await getStaff();
  if (!staff || !["owner", "cashier"].includes(staff.role)) return [];
  const db = await createServerSupabase();
  const { data } = await db.rpc("adeeb_pos_catalog");
  return ((data ?? []) as CatalogRow[]).filter((r) => r.stock > 0).slice(0, 24).map(toPos);
}

export type PosTrader = { id: string; name: string; tier: "standard" | "vip" };
export async function posTraders(): Promise<PosTrader[]> {
  const staff = await getStaff();
  if (!staff || !["owner", "cashier"].includes(staff.role)) return [];
  const db = await createServerSupabase();
  const { data } = await db.from("adeeb_traders").select("id, shop_name, price_tier").eq("active", true).order("shop_name");
  return (data ?? []).map((t) => ({ id: t.id, name: t.shop_name, tier: t.price_tier }));
}

export type SaleResult = { error?: string; number?: number; total?: number };

export async function posSale(
  items: { variantId: string; qty: number }[],
  payment: "cash" | "card" | "credit",
  discount: number,
  mode: "retail" | "wholesale" = "retail",
  trader: string | null = null,
): Promise<SaleResult> {
  const staff = await getStaff();
  if (!staff || !["owner", "cashier"].includes(staff.role)) return { error: "غير مصرّح" };
  if (payment === "credit" && !trader) return { error: "اختر التاجر للبيع الآجل" };
  const db = await createServerSupabase();
  const { data, error } = await db.rpc("adeeb_pos_sale", {
    p_items: items.map((i) => ({ variant_id: i.variantId, qty: i.qty })),
    p_payment: payment,
    p_discount: Math.max(0, Number(discount) || 0),
    p_mode: mode,
    p_trader: trader,
  });
  if (error || !data?.[0]) {
    const m = error?.message ?? "";
    if (m.startsWith("out_of_stock")) return { error: `المخزون ما بكفي: ${m.split(":")[1] ?? ""}` };
    if (m.includes("invalid_discount")) return { error: "الخصم أكبر من المجموع" };
    if (m.includes("no_open_session")) return { error: "افتح الصندوق أولاً" };
    if (m.includes("credit_needs_trader")) return { error: "اختر التاجر للبيع الآجل" };
    return { error: "ما قدرت أتمم البيع، جرّب مرة ثانية" };
  }
  return { number: Number(data[0].order_number), total: Number(data[0].order_total) };
}
