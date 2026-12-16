"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { getStaff, type Role } from "@/lib/auth";
import { localToISO } from "@/lib/tz";
import { parseVariantRows } from "@/lib/variant-rows";
import { createServerSupabase } from "@/lib/supabase/server";

export type FS = { error?: string; ok?: string };
const MANAGERS: Role[] = ["owner", "accountant"];

async function guard(roles: Role[]) {
  const s = await getStaff();
  if (!s || s.mustChangePassword || !roles.includes(s.role)) throw new Error("forbidden");
  return s;
}
const str = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();
const num = (fd: FormData, k: string) => Number(str(fd, k));
function fail(e: { message?: string } | null | undefined, map: Record<string, string> = {}): FS {
  const m = e?.message ?? "";
  const hit = Object.keys(map).find((k) => m.includes(k));
  return { error: hit ? map[hit] : "ما قدرت أنفّذ العملية، جرّب مرة ثانية" };
}

/* ---------- variant search for managers (purchases) ---------- */
export type VariantHit = { variantId: string; name: string; size: string | null; color: string | null; stock: number; cost: number };
export async function findVariants(q: string): Promise<VariantHit[]> {
  await guard(MANAGERS);
  const term = q.trim().replace(/[%_]/g, "").slice(0, 60);
  if (!term) return [];
  const db = await createServerSupabase();
  const cols = "id, size, color, stock, priv:adeeb_variant_private(cost_avg), products:adeeb_products!inner(name_ar)";
  const a = await db.from("adeeb_variants").select(cols).eq("barcode", term).limit(5);
  const b = a.data?.length ? a : await db.from("adeeb_variants").select(cols).ilike("products.name_ar", `%${term}%`).limit(30);
  return ((b.data ?? []) as unknown as { id: string; size: string | null; color: string | null; stock: number; priv: { cost_avg: number } | { cost_avg: number }[] | null; products: { name_ar: string } }[]).map((v) => ({
    variantId: v.id, name: v.products.name_ar, size: v.size, color: v.color, stock: v.stock, cost: Number((Array.isArray(v.priv) ? v.priv[0]?.cost_avg : v.priv?.cost_avg) ?? 0),
  }));
}

/* ---------- suppliers & purchases ---------- */
export async function addSupplier(_p: FS, fd: FormData): Promise<FS> {
  await guard(MANAGERS);
  if (!str(fd, "name")) return { error: "اكتب اسم المورد" };
  const db = await createServerSupabase();
  const { error } = await db.from("adeeb_suppliers").insert({ name: str(fd, "name"), phone: str(fd, "phone") || null, notes: str(fd, "notes") || null });
  if (error) return fail(error);
  revalidatePath("/admin/suppliers");
  return { ok: "تمت إضافة المورد" };
}

export type NewGoodsLine = { variantId: string; name: string; size: string | null; color: string | null; stock: number; cost: number; qty: number };
/** Brand-new goods on a purchase invoice: creates the product (draft) with its sizes at stock 0; the stock is added when the invoice is received. */
export async function createGoodsForPurchase(fd: FormData): Promise<FS & { lines?: NewGoodsLine[] }> {
  await guard(["owner"]);
  const name = str(fd, "name");
  const price = num(fd, "price"), cost = num(fd, "cost") || 0;
  if (!name) return { error: "اكتب اسم البضاعة" };
  if (!(price > 0)) return { error: "اكتب سعر البيع" };
  if (!(cost >= 0)) return { error: "التكلفة غير صحيحة" };
  const parsed = parseVariantRows(fd);
  if (parsed.error) return { error: parsed.error };
  if (parsed.rows.some((r) => r.qty < 1)) return { error: "اكتب كمية أكبر من صفر لكل خيار، أو احذف السطر" };
  const db = await createServerSupabase();
  const pack = Math.max(1, Math.floor(num(fd, "pack_size") || 1));
  const wholesale = str(fd, "wholesale_price");
  const { data: product, error } = await db.from("adeeb_products")
    .insert({ name_ar: name, slug: `p-${randomUUID().slice(0, 8)}`, category_id: str(fd, "category_id") || null, status: "draft", is_new: true })
    .select("id").single();
  if (error || !product) return fail(error);
  const { data: made, error: vErr } = await db.from("adeeb_variants").insert(
    parsed.rows.map((r) => ({ product_id: product.id, size: r.size, color: r.color, barcode: r.barcode, price, pack_size: pack, stock: 0 })),
  ).select("id, size, color");
  if (vErr || !made) {
    await db.from("adeeb_products").delete().eq("id", product.id);
    return fail(vErr, { barcode_key: "أحد الباركودات مستخدم لصنف ثاني" });
  }
  await Promise.all(made.map((v) => db.rpc("adeeb_save_variant_prices", { p_variant: v.id, p_wholesale: wholesale ? Number(wholesale) : null, p_vip: null, p_cost: cost })));
  const qtyBy = new Map(parsed.rows.map((r) => [`${r.size}|${r.color ?? ""}`, r.qty]));
  revalidatePath("/admin/products");
  return {
    ok: "انضافت البضاعة للفاتورة. المنتج محفوظ كمسودة، انشره من المنتجات بعد ما تضيف الصور.",
    lines: made.map((v) => ({ variantId: v.id, name, size: v.size, color: v.color, stock: 0, cost, qty: qtyBy.get(`${v.size}|${v.color ?? ""}`) ?? 1 })),
  };
}

export async function receivePurchase(
  supplier: string | null, note: string, items: { variantId: string; qty: number; cost: number }[],
  extra: { invoice?: string; paid?: number; method?: string } = {},
): Promise<FS & { number?: number }> {
  await guard(MANAGERS);
  if (!items.length) return { error: "أضف صنف واحد على الأقل" };
  const db = await createServerSupabase();
  const { data, error } = await db.rpc("adeeb_receive_purchase", {
    p_supplier: supplier || null, p_invoice: extra.invoice ?? "", p_date: null, p_note: note,
    p_paid: Math.max(0, Number(extra.paid) || 0), p_method: extra.method ?? "",
    p_items: items.map((i) => ({ variant_id: i.variantId, qty: i.qty, unit_cost: i.cost })),
  });
  if (error) return fail(error, { invalid_item: "الكمية أو التكلفة غير صحيحة", paid_exceeds_total: "المدفوع أكبر من قيمة الفاتورة" });
  revalidatePath("/admin/purchases");
  revalidatePath("/admin/products");
  return { ok: "تم استلام البضاعة وتحديث المخزون وتكلفة الصنف", number: Number(data) };
}

/* ---------- stock count ---------- */
export async function startCount(_p: FS, fd: FormData): Promise<FS> {
  await guard(MANAGERS);
  const db = await createServerSupabase();
  const { data, error } = await db.rpc("adeeb_start_stock_count", { p_note: str(fd, "note"), p_category: str(fd, "category") || null });
  if (error) return fail(error, { count_already_open: "في جرد مفتوح، أغلقه أولاً" });
  revalidatePath("/admin/stock-count");
  return { ok: String(data) };
}
export async function saveCountLine(fd: FormData) {
  await guard(MANAGERS);
  const v = str(fd, "counted");
  const db = await createServerSupabase();
  await db.rpc("adeeb_save_count_line", { p_count: str(fd, "count"), p_variant: str(fd, "variant"), p_counted: v === "" ? null : Math.floor(Number(v)) });
  revalidatePath(`/admin/stock-count/${str(fd, "count")}`);
}
export async function closeCount(fd: FormData) {
  await guard(MANAGERS);
  const db = await createServerSupabase();
  await db.rpc("adeeb_close_stock_count", { p_count: str(fd, "count") });
  revalidatePath("/admin/stock-count");
  revalidatePath(`/admin/stock-count/${str(fd, "count")}`);
  revalidatePath("/admin/products");
}

/* ---------- cash register ---------- */
export async function openRegister(_p: FS, fd: FormData): Promise<FS> {
  await guard(["owner", "cashier"]);
  const db = await createServerSupabase();
  const { error } = await db.rpc("adeeb_open_cash_session", { p_opening: num(fd, "opening") || 0 });
  if (error) return fail(error, { one_open_session: "الصندوق مفتوح أصلاً" });
  revalidatePath("/admin/pos");
  return { ok: "تم فتح الصندوق" };
}
export async function closeRegister(_p: FS, fd: FormData): Promise<FS> {
  await guard(["owner", "cashier"]);
  if (str(fd, "counted") === "") return { error: "اكتب المبلغ الفعلي اللي بالصندوق" };
  const db = await createServerSupabase();
  const { data, error } = await db.rpc("adeeb_close_cash_session", { p_counted: num(fd, "counted"), p_note: str(fd, "note") });
  if (error) return fail(error, { no_open_session: "ما في صندوق مفتوح" });
  const r = data?.[0];
  revalidatePath("/admin/pos");
  revalidatePath("/admin/cash");
  return { ok: `المتوقع ₪ ${r.expected} · الفعلي ₪ ${r.counted} · الفرق ₪ ${r.diff}` };
}
export async function cashStatus() {
  await guard(["owner", "cashier"]);
  const db = await createServerSupabase();
  const { data } = await db.rpc("adeeb_my_cash_status");
  const r = data?.[0];
  return r ? { opening: Number(r.opening_cash), sales: Number(r.cash_sales), since: String(r.opened_at) } : null;
}

/* ---------- employees, shifts, attendance ---------- */
export async function addEmployee(_p: FS, fd: FormData): Promise<FS> {
  await guard(MANAGERS);
  if (!str(fd, "name")) return { error: "اكتب اسم الموظف" };
  const db = await createServerSupabase();
  const { error } = await db.from("adeeb_employees").insert({
    full_name: str(fd, "name"), phone: str(fd, "phone") || null, job_title: str(fd, "title") || null,
    hourly_rate: num(fd, "hourly") || 0, monthly_salary: num(fd, "salary") || 0,
  });
  if (error) return fail(error);
  revalidatePath("/admin/employees");
  return { ok: "تمت إضافة الموظف" };
}
export async function toggleEmployee(fd: FormData) {
  await guard(MANAGERS);
  const db = await createServerSupabase();
  await db.from("adeeb_employees").update({ active: str(fd, "active") === "true" }).eq("id", str(fd, "id"));
  revalidatePath("/admin/employees");
}
export async function checkIn(fd: FormData) {
  await guard(MANAGERS);
  const db = await createServerSupabase();
  const id = str(fd, "id");
  const { data } = await db.from("adeeb_attendance").select("id").eq("employee_id", id).is("check_out", null).limit(1);
  if (!data?.length) await db.from("adeeb_attendance").insert({ employee_id: id });
  revalidatePath("/admin/attendance");
}
export async function checkOut(fd: FormData) {
  await guard(MANAGERS);
  const db = await createServerSupabase();
  await db.from("adeeb_attendance").update({ check_out: new Date().toISOString() }).eq("employee_id", str(fd, "id")).is("check_out", null);
  revalidatePath("/admin/attendance");
}
export async function updateEmployee(_p: FS, fd: FormData): Promise<FS> {
  await guard(MANAGERS);
  if (!str(fd, "name")) return { error: "اكتب اسم الموظف" };
  const hourly = num(fd, "hourly"), salary = num(fd, "salary");
  if (!(hourly >= 0) || !(salary >= 0)) return { error: "الأجر والراتب لازم يكونوا أرقام صحيحة" };
  const db = await createServerSupabase();
  const { error } = await db.from("adeeb_employees").update({
    full_name: str(fd, "name"), phone: str(fd, "phone") || null, job_title: str(fd, "title") || null,
    hourly_rate: hourly, monthly_salary: salary, active: str(fd, "active") === "true",
  }).eq("id", str(fd, "id"));
  if (error) return fail(error);
  revalidatePath("/admin/employees", "layout");
  return { ok: "تم حفظ بيانات الموظف" };
}
function parseTimes(fd: FormData): { in?: string; out?: string | null; error?: string } {
  const i = localToISO(str(fd, "check_in"));
  if (!i) return { error: "اكتب وقت الحضور" };
  const outRaw = str(fd, "check_out");
  const o = outRaw ? localToISO(outRaw) : null;
  if (outRaw && !o) return { error: "وقت الخروج غير صحيح" };
  if (o && +new Date(o) <= +new Date(i)) return { error: "وقت الخروج لازم يكون بعد الحضور" };
  if (o && +new Date(o) - +new Date(i) > 24 * 36e5) return { error: "الدوام الواحد ما بزيد عن 24 ساعة" };
  return { in: i, out: o };
}
export async function addAttendance(_p: FS, fd: FormData): Promise<FS> {
  await guard(MANAGERS);
  const t = parseTimes(fd);
  if (t.error) return { error: t.error };
  const db = await createServerSupabase();
  const { error } = await db.from("adeeb_attendance").insert({ employee_id: str(fd, "employee"), check_in: t.in, check_out: t.out, note: str(fd, "note") || null });
  if (error) return fail(error);
  revalidatePath("/admin/employees", "layout");
  return { ok: "تمت إضافة الدوام" };
}
export async function updateAttendance(_p: FS, fd: FormData): Promise<FS> {
  await guard(MANAGERS);
  const t = parseTimes(fd);
  if (t.error) return { error: t.error };
  const db = await createServerSupabase();
  const { error } = await db.from("adeeb_attendance").update({ check_in: t.in, check_out: t.out, note: str(fd, "note") || null }).eq("id", str(fd, "id"));
  if (error) return fail(error);
  revalidatePath("/admin/employees", "layout");
  return { ok: "تم تعديل الدوام" };
}
export async function deleteAttendance(fd: FormData) {
  await guard(MANAGERS);
  const db = await createServerSupabase();
  await db.from("adeeb_attendance").delete().eq("id", str(fd, "id"));
  revalidatePath("/admin/employees", "layout");
}
export async function updateSupplier(_p: FS, fd: FormData): Promise<FS> {
  await guard(MANAGERS);
  if (!str(fd, "name")) return { error: "اكتب اسم المورد" };
  const db = await createServerSupabase();
  const { error } = await db.from("adeeb_suppliers").update({
    name: str(fd, "name"), phone: str(fd, "phone") || null, notes: str(fd, "notes") || null, active: str(fd, "active") === "true",
  }).eq("id", str(fd, "id"));
  if (error) return fail(error);
  revalidatePath("/admin/suppliers", "layout");
  return { ok: "تم حفظ بيانات المورد" };
}

/* ---------- settings, categories, banners (owner) ---------- */
export async function saveSettings(_p: FS, fd: FormData): Promise<FS> {
  await guard(["owner"]);
  const db = await createServerSupabase();
  const zones = [
    { id: "west_bank", name: "الضفة الغربية", fee: Math.max(0, num(fd, "fee_west_bank") || 0) },
    { id: "jerusalem", name: "القدس", fee: Math.max(0, num(fd, "fee_jerusalem") || 0) },
    { id: "inside", name: "الداخل", fee: Math.max(0, num(fd, "fee_inside") || 0) },
  ];
  const rows = [
    { key: "delivery_zones", value: zones },
    { key: "free_delivery_over", value: Math.max(0, num(fd, "free_delivery_over") || 0) },
    { key: "whatsapp", value: str(fd, "whatsapp") },
    { key: "store_phone", value: str(fd, "store_phone") },
    { key: "store_address", value: str(fd, "store_address") },
    { key: "opening_hours", value: str(fd, "opening_hours") },
    { key: "privacy_policy", value: String(fd.get("privacy_policy") ?? "") },
    { key: "refund_policy", value: String(fd.get("refund_policy") ?? "") },
  ];
  const { error } = await db.from("adeeb_settings").upsert(rows);
  if (error) return fail(error);
  revalidatePath("/", "layout");
  return { ok: "تم حفظ الإعدادات" };
}
export async function saveCategory(_p: FS, fd: FormData): Promise<FS> {
  await guard(["owner"]);
  const slug = str(fd, "slug").toLowerCase();
  if (!str(fd, "name") || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) return { error: "اكتب الاسم والرابط (إنجليزي وشرطات)" };
  const db = await createServerSupabase();
  const { error } = await db.from("adeeb_categories").insert({ name_ar: str(fd, "name"), slug, sort: Math.floor(num(fd, "sort")) || 0 });
  if (error) return fail(error, { duplicate: "الرابط مستخدم" });
  revalidatePath("/admin/categories");
  revalidatePath("/", "layout");
  return { ok: "تمت إضافة القسم" };
}
export async function toggleCategory(fd: FormData) {
  await guard(["owner"]);
  const db = await createServerSupabase();
  await db.from("adeeb_categories").update({ active: str(fd, "active") === "true" }).eq("id", str(fd, "id"));
  revalidatePath("/admin/categories");
  revalidatePath("/", "layout");
}
export async function saveBanner(_p: FS, fd: FormData): Promise<FS> {
  await guard(["owner"]);
  const img = str(fd, "image_url");
  if (!/^https:\/\//.test(img)) return { error: "رابط الصورة لازم يبدأ بـ https://" };
  const db = await createServerSupabase();
  const { error } = await db.from("adeeb_banners").insert({ placement: str(fd, "placement") === "promo" ? "promo" : "hero", title_ar: str(fd, "title") || null, link_url: str(fd, "link") || null, image_url: img, sort: Math.floor(num(fd, "sort")) || 0 });
  if (error) return fail(error);
  revalidatePath("/admin/banners");
  revalidatePath("/");
  return { ok: "تمت إضافة البانر" };
}
export async function toggleBanner(fd: FormData) {
  await guard(["owner"]);
  const db = await createServerSupabase();
  if (str(fd, "delete") === "1") await db.from("adeeb_banners").delete().eq("id", str(fd, "id"));
  else await db.from("adeeb_banners").update({ active: str(fd, "active") === "true" }).eq("id", str(fd, "id"));
  revalidatePath("/admin/banners");
  revalidatePath("/");
}

/* ---------- product edit & images ---------- */
export async function updateProduct(_p: FS, fd: FormData): Promise<FS> {
  await guard(["owner"]);
  if (!str(fd, "name")) return { error: "اكتب اسم المنتج" };
  const db = await createServerSupabase();
  const { error } = await db.from("adeeb_products").update({
    name_ar: str(fd, "name"), name_en: str(fd, "name_en") || null, description_ar: str(fd, "description") || null, category_id: str(fd, "category") || null,
    is_new: fd.get("is_new") === "on", show_retail: fd.get("show_retail") === "on", show_wholesale: fd.get("show_wholesale") === "on",
    updated_at: new Date().toISOString(),
  }).eq("id", str(fd, "id"));
  if (error) return fail(error);
  revalidatePath(`/admin/products/${str(fd, "id")}`);
  revalidatePath("/", "layout");
  return { ok: "تم الحفظ" };
}
export async function uploadImage(_p: FS, fd: FormData): Promise<FS> {
  await guard(["owner"]);
  const id = str(fd, "id");
  const file = fd.get("file");
  if (!(file instanceof File) || file.size === 0) return { error: "اختر صورة" };
  if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return { error: "الصيغ المسموحة: JPG أو PNG أو WEBP" };
  if (file.size > 5 * 1024 * 1024) return { error: "حجم الصورة أكبر من 5MB" };
  const db = await createServerSupabase();
  const ext = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
  const path = `${id}/${randomUUID()}.${ext}`;
  const up = await db.storage.from("adeeb-products").upload(path, file, { contentType: file.type });
  if (up.error) return fail(up.error);
  const { data: pub } = db.storage.from("adeeb-products").getPublicUrl(path);
  const { count } = await db.from("adeeb_product_images").select("id", { count: "exact", head: true }).eq("product_id", id);
  const { error } = await db.from("adeeb_product_images").insert({ product_id: id, url: pub.publicUrl, sort: count ?? 0, color: str(fd, "color") || null });
  if (error) return fail(error);
  revalidatePath(`/admin/products/${id}`);
  revalidatePath("/", "layout");
  return { ok: "تم رفع الصورة" };
}
export async function deleteImage(fd: FormData) {
  await guard(["owner"]);
  const db = await createServerSupabase();
  const url = str(fd, "url");
  const marker = "/object/public/adeeb-products/";
  if (url.includes(marker)) await db.storage.from("adeeb-products").remove([decodeURIComponent(url.split(marker)[1])]);
  await db.from("adeeb_product_images").delete().eq("id", str(fd, "id"));
  revalidatePath(`/admin/products/${str(fd, "product")}`);
  revalidatePath("/", "layout");
}
export async function addVariants(_p: FS, fd: FormData): Promise<FS> {
  await guard(["owner"]);
  const price = num(fd, "price");
  if (!(price > 0)) return { error: "اكتب سعر المفرق" };
  const pack = Math.max(1, Math.floor(num(fd, "pack_size") || 1));
  const wholesale = str(fd, "wholesale");
  const parsed = parseVariantRows(fd);
  if (parsed.error) return { error: parsed.error };
  const db = await createServerSupabase();
  const { data: made, error } = await db.from("adeeb_variants").insert(parsed.rows.map((r) => ({
    product_id: str(fd, "id"), size: r.size, color: r.color, barcode: r.barcode, price, pack_size: pack,
    sale_price: str(fd, "sale") ? num(fd, "sale") : null, stock: r.qty,
  }))).select("id");
  if (error || !made) return fail(error, { barcode_key: "أحد الباركودات مستخدم لصنف ثاني", duplicate: "هذا الخيار مضاف مسبقاً" });
  if (wholesale) await Promise.all(made.map((v) => db.rpc("adeeb_save_variant_prices", { p_variant: v.id, p_wholesale: Number(wholesale), p_vip: null, p_cost: null })));
  revalidatePath(`/admin/products/${str(fd, "id")}`);
  return { ok: "تمت إضافة الخيارات والكميات" };
}

/* ---------- staff accounts (owner) ---------- */
const STAFF_ERR = { email_exists: "الإيميل مستخدم", invalid_email: "الإيميل غير صحيح", weak_password: "كلمة السر 8 أحرف على الأقل" };
export async function createStaff(_p: FS, fd: FormData): Promise<FS> {
  await guard(["owner"]);
  const role = str(fd, "role");
  if (!["owner", "accountant", "cashier"].includes(role) || !str(fd, "name")) return { error: "عبّي الاسم والدور" };
  const db = await createServerSupabase();
  const { error } = await db.rpc("adeeb_create_staff", { p_email: str(fd, "email"), p_name: str(fd, "name"), p_role: role, p_password: str(fd, "password") });
  if (error) return fail(error, STAFF_ERR);
  revalidatePath("/admin/staff");
  return { ok: "تم إنشاء الحساب. بيغيّر كلمة السر عند أول دخول." };
}
export async function resetStaffPassword(_p: FS, fd: FormData): Promise<FS> {
  await guard(["owner"]);
  const db = await createServerSupabase();
  const { error } = await db.rpc("adeeb_reset_staff_password", { p_staff: str(fd, "id"), p_password: str(fd, "password") });
  if (error) return fail(error, STAFF_ERR);
  revalidatePath("/admin/staff");
  return { ok: "تم تعيين كلمة سر مؤقتة" };
}
export async function changeStaffEmail(_p: FS, fd: FormData): Promise<FS> {
  await guard(["owner"]);
  const db = await createServerSupabase();
  const { error } = await db.rpc("adeeb_update_staff_email", { p_staff: str(fd, "id"), p_email: str(fd, "email") });
  if (error) return fail(error, STAFF_ERR);
  revalidatePath("/admin/staff");
  return { ok: "تم تغيير الإيميل" };
}
export async function toggleStaff(fd: FormData) {
  const me = await guard(["owner"]);
  if (str(fd, "id") === me.id) return;
  const db = await createServerSupabase();
  await db.from("adeeb_staff").update({ active: str(fd, "active") === "true" }).eq("id", str(fd, "id"));
  revalidatePath("/admin/staff");
}

/* ---------- wholesale traders (owner creates; managers record payments) ---------- */
const TRADER_ERR = { ...STAFF_ERR, invalid_shop: "اكتب اسم المحل", invalid_tier: "اختر قائمة الأسعار" };
export async function createTrader(_p: FS, fd: FormData): Promise<FS> {
  await guard(["owner"]);
  const db = await createServerSupabase();
  const { error } = await db.rpc("adeeb_create_trader", {
    p_email: str(fd, "email"), p_password: str(fd, "password"), p_shop: str(fd, "shop"), p_owner: str(fd, "owner") || null,
    p_phone: str(fd, "phone") || null, p_city: str(fd, "city") || null, p_credit_limit: Math.max(0, num(fd, "limit") || 0),
    p_tier: str(fd, "tier") === "vip" ? "vip" : "standard", p_address: str(fd, "address") || null,
  });
  if (error) return fail(error, TRADER_ERR);
  revalidatePath("/admin/traders");
  return { ok: `تم فتح الحساب. أرسل للتاجر: الإيميل ${str(fd, "email")} وكلمة السر المؤقتة، وبيغيّرها أول ما يدخل.` };
}
export async function updateTrader(_p: FS, fd: FormData): Promise<FS> {
  await guard(["owner"]);
  if (!str(fd, "shop")) return { error: "اكتب اسم المحل" };
  const db = await createServerSupabase();
  const { error } = await db.from("adeeb_traders").update({
    shop_name: str(fd, "shop"), owner_name: str(fd, "owner") || null, phone: str(fd, "phone") || null, city: str(fd, "city") || null,
    address: str(fd, "address") || null, credit_limit: Math.max(0, num(fd, "limit") || 0), price_tier: str(fd, "tier") === "vip" ? "vip" : "standard",
    active: str(fd, "active") === "true", notes: str(fd, "notes") || null,
  }).eq("id", str(fd, "id"));
  if (error) return fail(error);
  revalidatePath("/admin/traders", "layout");
  return { ok: "تم حفظ بيانات التاجر" };
}
export async function resetTraderPassword(_p: FS, fd: FormData): Promise<FS> {
  await guard(["owner"]);
  const db = await createServerSupabase();
  const { error } = await db.rpc("adeeb_reset_trader_password", { p_trader: str(fd, "id"), p_password: str(fd, "password") });
  if (error) return fail(error, STAFF_ERR);
  return { ok: "تم تعيين كلمة سر مؤقتة. أرسلها للتاجر." };
}
export async function recordTraderPayment(_p: FS, fd: FormData): Promise<FS> {
  await guard(MANAGERS);
  const amount = num(fd, "amount");
  if (!(amount > 0)) return { error: "اكتب مبلغ الدفعة" };
  const db = await createServerSupabase();
  const { error } = await db.rpc("adeeb_record_trader_payment", { p_trader: str(fd, "id"), p_amount: amount, p_note: str(fd, "note") || null });
  if (error) return fail(error);
  revalidatePath("/admin/traders", "layout");
  return { ok: "تم تسجيل الدفعة" };
}

/* ---------- expenses (managers) ---------- */
export async function recordExpense(_p: FS, fd: FormData): Promise<FS> {
  await guard(MANAGERS);
  const amount = num(fd, "amount");
  if (!(amount > 0)) return { error: "اكتب المبلغ" };
  const db = await createServerSupabase();
  const { error } = await db.rpc("adeeb_record_expense", {
    p_category: str(fd, "category") || null, p_amount: amount, p_date: str(fd, "date") || null, p_method: str(fd, "method") || null, p_note: str(fd, "note") || null,
  });
  if (error) return fail(error);
  revalidatePath("/admin/reports");
  return { ok: "تم تسجيل المصروف" };
}

/* ---------- trader applications (owner decides) ---------- */
export type ApproveState = FS & { email?: string; password?: string; whatsapp?: string };
const APPLICATION_ERR = { ...STAFF_ERR, already_decided: "هذا الطلب انحسم من قبل" };

export async function approveApplication(_p: ApproveState, fd: FormData): Promise<ApproveState> {
  await guard(["owner"]);
  const email = str(fd, "email").toLowerCase();
  const password = str(fd, "password");
  const db = await createServerSupabase();
  const { error } = await db.rpc("adeeb_approve_trader_application", {
    p_application: str(fd, "id"), p_email: email, p_password: password,
    p_credit_limit: Math.max(0, num(fd, "limit") || 0), p_tier: str(fd, "tier") === "vip" ? "vip" : "standard", p_note: str(fd, "note") || null,
  });
  if (error) return fail(error, APPLICATION_ERR);
  revalidatePath("/admin/traders");
  const phone = str(fd, "phone").replace(/\D/g, "").replace(/^0/, "970");
  const msg = `أهلاً ${str(fd, "name")}، تمت الموافقة على طلب حساب التاجر في معرض الأديب.\nالإيميل: ${email}\nكلمة السر المؤقتة: ${password}\nادخل من صفحة التجار وغيّر كلمة السر أول مرة.`;
  return { ok: "تم فتح الحساب", email, password, whatsapp: phone ? `https://wa.me/${phone}?text=${encodeURIComponent(msg)}` : undefined };
}

export async function rejectApplication(_p: FS, fd: FormData): Promise<FS> {
  await guard(["owner"]);
  const db = await createServerSupabase();
  const { error } = await db.rpc("adeeb_reject_trader_application", { p_application: str(fd, "id"), p_note: str(fd, "note") || null });
  if (error) return fail(error, APPLICATION_ERR);
  revalidatePath("/admin/traders");
  return { ok: "تم رفض الطلب" };
}
