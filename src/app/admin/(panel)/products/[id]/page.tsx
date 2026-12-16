import { VariantRows } from "@/components/admin/variant-rows";
import Link from "next/link";
import { notFound } from "next/navigation";
import Image from "next/image";
import { Suspense } from "react";
import { updateVariant } from "@/app/admin/actions";
import { addVariants, deleteImage, updateProduct, uploadImage } from "@/app/admin/modules";
import { ActionForm, Field, inputCls } from "@/components/admin/action-form";
import { Card, money, td, th } from "@/components/admin/bits";
import { requireStaff } from "@/lib/auth";
import { createServerSupabase } from "@/lib/supabase/server";

const input = "w-20 rounded-lg border-2 border-line px-2 py-1.5 text-end";
type Priv = { wholesale_price: number | null; wholesale_vip_price: number | null; cost_avg: number };
/** The private-price row is one-to-one; PostgREST may hand it back as an object or a one-item array. */
const priv = (v: { priv: unknown }): Priv | null => (Array.isArray(v.priv) ? (v.priv[0] ?? null) : (v.priv as Priv | null));

async function ProductEdit({ params }: { params: Promise<{ id: string }> }) {
  const staff = await requireStaff(["owner", "accountant"]);
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const db = await createServerSupabase();
  const { data: p } = await db
    .from("adeeb_products")
    .select("id, name_ar, name_en, slug, status, description_ar, category_id, is_new, show_retail, show_wholesale, product_variants:adeeb_variants(id, size, color, price, sale_price, stock, barcode, pack_size, priv:adeeb_variant_private(wholesale_price, wholesale_vip_price, cost_avg)), product_images:adeeb_product_images(id, url, color, sort)")
    .eq("id", id)
    .maybeSingle();
  if (!p) notFound();
  const { data: cats } = await db.from("adeeb_categories").select("id, name_ar").order("sort");
  const images = [...p.product_images].sort((a, b) => a.sort - b.sort);
  const variants = [...p.product_variants].sort((a, b) => `${a.color}${a.size}`.localeCompare(`${b.color}${b.size}`));
  const canEdit = staff.role === "owner";
  return (
    <div className="flex flex-col gap-6">
      <Link href="/admin/products" className="text-brand">← المنتجات</Link>
      <h1 className="font-display text-3xl font-extrabold text-navy">{p.name_ar}</h1>
      <Card title="الأصناف والأسعار (مفرق وجملة)" className="overflow-x-auto">
        <table className="w-full min-w-[980px]">
          <thead><tr><th className={th}>الصنف</th><th className={th}>مفرق · عرض · جملة · كبار التجار · الكرتونة · المخزون · الباركود</th><th className={th}>التكلفة</th></tr></thead>
          <tbody>
            {variants.map((v) => (
              <tr key={v.id} className="border-t border-line">
                <td className={td}>{[v.size, v.color].filter(Boolean).join(" · ")}</td>
                <td className="p-0">
                  {canEdit ? (
                    <form action={updateVariant} className="flex items-center gap-3 px-3 py-2">
                      <input type="hidden" name="id" value={v.id} />
                      <input type="hidden" name="product_id" value={p.id} />
                      <input name="price" type="number" step="0.01" min="0" defaultValue={v.price} dir="ltr" className={input} aria-label="السعر" />
                      <input name="sale_price" type="number" step="0.01" min="0" defaultValue={v.sale_price ?? ""} dir="ltr" className={input} aria-label="سعر العرض" placeholder="عرض" />
                      <input name="wholesale_price" type="number" step="0.01" min="0" defaultValue={priv(v)?.wholesale_price ?? ""} dir="ltr" className={`${input} border-purple/40`} aria-label="سعر الجملة" placeholder="جملة" />
                      <input name="wholesale_vip_price" type="number" step="0.01" min="0" defaultValue={priv(v)?.wholesale_vip_price ?? ""} dir="ltr" className={`${input} border-purple/40`} aria-label="سعر كبار التجار" placeholder="VIP" />
                      <input name="pack_size" type="number" step="1" min="1" defaultValue={v.pack_size} dir="ltr" className={input} aria-label="حبات بالكرتونة" />
                      <input name="stock" type="number" step="1" min="0" defaultValue={v.stock} dir="ltr" className={input} aria-label="المخزون" />
                      <input name="barcode" defaultValue={v.barcode ?? ""} dir="ltr" placeholder="امسح الباركود" className="w-44 rounded-lg border-2 border-line px-2 py-1.5" aria-label="الباركود" />
                      <button className="btn btn-primary btn-sm">حفظ</button>
                    </form>
                  ) : (
                    <span className="px-3">{v.stock}</span>
                  )}
                </td>
                <td className={td}>{money(Number(priv(v)?.cost_avg ?? 0))}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
      {canEdit && (
        <>
          <Card title="بيانات المنتج">
            <ActionForm action={updateProduct} label="حفظ البيانات">
              <input type="hidden" name="id" value={p.id} />
              <Field label="الاسم"><input name="name" defaultValue={p.name_ar} required className={inputCls} /></Field>
              <Field label="الوصف"><textarea name="description" rows={4} defaultValue={p.description_ar ?? ""} className={inputCls} /></Field>
              <Field label="القسم"><select name="category" defaultValue={p.category_id ?? ""} className={inputCls}><option value="">بدون</option>{(cats ?? []).map((c) => <option key={c.id} value={c.id}>{c.name_ar}</option>)}</select></Field>
              <Field label="الاسم بالإنجليزي"><input name="name_en" defaultValue={p.name_en ?? ""} dir="ltr" className={inputCls} /></Field>
              <div className="flex flex-wrap gap-x-6 gap-y-2 font-bold">
                <label className="flex items-center gap-2"><input type="checkbox" name="is_new" defaultChecked={p.is_new} /> علّمه كمنتج جديد</label>
                <label className="flex items-center gap-2"><input type="checkbox" name="show_retail" defaultChecked={p.show_retail} /> يظهر بالمتجر (مفرق)</label>
                <label className="flex items-center gap-2"><input type="checkbox" name="show_wholesale" defaultChecked={p.show_wholesale} /> يظهر لتجار الجملة</label>
              </div>
            </ActionForm>
          </Card>
          <Card title="إضافة حجم أو لون جديد">
            <ActionForm action={addVariants} label="إضافة الخيارات" className="flex flex-col gap-4">
              <input type="hidden" name="id" value={p.id} />
              <div className="grid gap-3 md:grid-cols-2">
                <Field label="السعر"><input name="price" type="number" step="0.01" min={0} required dir="ltr" defaultValue={variants[0]?.price ?? ""} className={inputCls} /></Field>
                <Field label="سعر عرض (اختياري)"><input name="sale" type="number" step="0.01" min={0} dir="ltr" className={inputCls} /></Field>
                <Field label="سعر الجملة للحبة"><input name="wholesale" type="number" step="0.01" min={0} dir="ltr" defaultValue={(variants[0] ? priv(variants[0])?.wholesale_price : null) ?? ""} className={inputCls} /></Field>
                <Field label="حبات بالكرتونة"><input name="pack_size" type="number" step="1" min={1} dir="ltr" defaultValue={variants[0]?.pack_size ?? 1} className={inputCls} /></Field>
              </div>
              <VariantRows withColor initial={[""]} />
            </ActionForm>
          </Card>
          <Card title="الصور">
            <div className="mb-4 flex flex-wrap gap-3">
              {images.map((im) => (
                <div key={im.id} className="flex flex-col items-center gap-1">
                  <Image src={im.url} alt="" width={96} height={120} unoptimized className="h-[120px] w-24 rounded-xl object-cover" />
                  <form action={deleteImage}><input type="hidden" name="id" value={im.id} /><input type="hidden" name="url" value={im.url} /><input type="hidden" name="product" value={p.id} /><button className="text-sm text-red-700 underline">حذف</button></form>
                </div>
              ))}
            </div>
            <ActionForm action={uploadImage} label="رفع صورة">
              <input type="hidden" name="id" value={p.id} />
              <Field label="الصورة (JPG/PNG/WEBP حتى 5MB)"><input name="file" type="file" accept="image/jpeg,image/png,image/webp" required className={inputCls} /></Field>
              <Field label="اللون / الدرجة (اختياري)"><input name="color" className={inputCls} /></Field>
            </ActionForm>
          </Card>
        </>
      )}
      <p className="text-muted">لإضافة باركود لصنف: حط المؤشر بخانة الباركود وامسح الملصق بالجهاز، وبعدها احفظ.</p>
    </div>
  );
}

export default function ProductEditPage({ params }: { params: Promise<{ id: string }> }) {
  return <Suspense fallback={<p>...</p>}><ProductEdit params={params} /></Suspense>;
}
