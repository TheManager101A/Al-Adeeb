"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import { useT } from "@/lib/i18n";
import { cartStore } from "@/lib/cart-store";
import { formatPrice, type ProductDetail } from "@/lib/catalog";
import { Hanger } from "./brand";


export function ProductView({ product }: { product: ProductDetail }) {
  const t = useT();
  const pname = t(product.name, product.nameEn);
  const colors = useMemo(() => {
    const m = new Map<string, string | null>();
    product.variants.forEach((v) => v.color && !m.has(v.color) && m.set(v.color, v.colorHex));
    return [...m.entries()].map(([name, hex]) => ({ name, hex }));
  }, [product.variants]);
  const sizes = useMemo(
    () =>
      [...new Set(product.variants.map((v) => v.size).filter(Boolean) as string[])],
    [product.variants],
  );

  const [color, setColor] = useState<string | null>(colors[0]?.name ?? null);
  const [size, setSize] = useState<string | null>(sizes.length === 1 ? sizes[0] : null);
  const [qty, setQty] = useState(1);
  const [active, setActive] = useState(0);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const images = useMemo(() => {
    const byColor = color ? product.images.filter((i) => i.color === color) : [];
    return byColor.length ? byColor : product.images;
  }, [product.images, color]);

  const variantFor = (s: string | null) =>
    product.variants.find((v) => (v.size ?? null) === s && (v.color ?? null) === (color ?? null));
  const current = size || !sizes.length ? variantFor(size) : undefined;
  const reference = current ?? product.variants[0];
  const price = current ? (current.salePrice ?? current.price) : Math.min(...product.variants.map((v) => v.salePrice ?? v.price));
  const original = current ? current.price : reference?.price;
  const hasSale = !!reference && price < (original ?? price);
  const discount = hasSale && original ? Math.round((1 - price / original) * 100) : null;

  function add() {
    if (sizes.length && !size) return setMsg({ ok: false, text: t("اختر الحجم أولاً", "Choose a size first") });
    if (!current) return setMsg({ ok: false, text: t("هذا الخيار غير متوفر", "This option is not available") });
    if (current.stock < qty) return setMsg({ ok: false, text: t("الكمية المطلوبة غير متوفرة", "Requested quantity is not available") });
    cartStore.add(
      {
        variantId: current.id,
        slug: product.slug,
        name: product.name,
        nameEn: product.nameEn,
        size: current.size,
        color: current.color,
        price: current.salePrice ?? current.price,
        image: images[0]?.url ?? null,
      },
      qty,
    );
    setMsg({ ok: true, text: t("انضافت للسلة", "Added to cart") });
  }

  const chip = (selected: boolean, disabled = false) =>
    `min-w-12 rounded-full border-2 px-4 py-2 font-bold transition ${
      selected ? "border-navy bg-navy text-white" : "border-line bg-white text-ink hover:border-brand"
    } ${disabled ? "cursor-not-allowed text-muted line-through opacity-50" : ""}`;

  return (
    <section className="mx-auto max-w-[1320px] px-4 py-8 md:px-6">
      <nav aria-label={t("مسار التنقل", "Breadcrumb")} className="mb-6 flex flex-wrap gap-2 text-sm text-muted">
        <Link href="/" className="hover:text-brand">{t("الرئيسية", "Home")}</Link>/
        {product.category && (<><Link href={`/c/${product.category.slug}`} className="hover:text-brand">{t(product.category.name, product.category.nameEn)}</Link>/</>)}
        <span className="text-ink">{pname}</span>
      </nav>
      <div className="grid gap-8 md:grid-cols-2 lg:gap-14">
        <div>
          <div className="relative aspect-[4/5] overflow-hidden rounded-[24px] bg-pink-soft">
            {images[active] ? (
              <Image src={images[active].url} alt={pname} fill priority sizes="(min-width:768px) 50vw, 100vw" className="object-cover" />
            ) : (
              <div className="flex h-full items-center justify-center text-brand/30"><Hanger className="h-20 w-24" strokeWidth={4} /></div>
            )}
          </div>
          {images.length > 1 && (
            <div className="mt-3 grid grid-cols-5 gap-3">
              {images.map((img, i) => (
                <button
                  key={img.url}
                  onClick={() => setActive(i)}
                  aria-label={`${t("صورة", "Image")} ${i + 1}`}
                  className={`relative aspect-square overflow-hidden rounded-xl border-2 ${i === active ? "border-brand" : "border-transparent"}`}
                >
                  <Image src={img.url} alt="" fill sizes="120px" className="object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="flex flex-col gap-5">
          <div className="flex flex-wrap gap-2">
            {discount ? <span dir="ltr" className="rounded-full bg-yellow-soft border border-[#e6dca6] px-3 py-1 text-sm font-bold text-navy">-{discount}%</span> : null}
            {product.isNew && <span className="rounded-full bg-yellow-soft border border-[#e6dca6] px-3 py-1 text-sm font-bold text-navy">{t("جديد", "New")}</span>}
          </div>
          <h1 className="font-display text-3xl font-extrabold leading-snug text-navy md:text-4xl">{pname}</h1>
          <div className="flex items-baseline gap-3">
            <span className="text-3xl font-extrabold text-navy">{formatPrice(price)}</span>
            {hasSale && original && <span className="text-xl text-muted line-through">{formatPrice(original)}</span>}
          </div>

          {colors.length > 0 && (
            <div>
              <div className="mb-2 font-bold">{t("اللون / الدرجة", "Shade")}: <span className="font-normal text-muted">{color}</span></div>
              <div className="flex flex-wrap gap-3">
                {colors.map((c) => (
                  <button
                    key={c.name}
                    aria-label={c.name}
                    aria-pressed={color === c.name}
                    onClick={() => { setColor(c.name); setActive(0); setMsg(null); }}
                    className={`h-10 w-10 rounded-full border-2 border-white shadow ring-2 ${color === c.name ? "ring-navy" : "ring-line"}`}
                    style={{ background: c.hex ?? "#ccc" }}
                  />
                ))}
              </div>
            </div>
          )}

          {sizes.length > 0 && (
            <div>
              <div className="mb-2 font-bold">{t("الحجم", "Size")}: <span className="font-normal text-muted">{size ?? t("اختر الحجم", "Choose a size")}</span></div>
              <div className="flex flex-wrap gap-2.5">
                {sizes.map((s) => {
                  const v = variantFor(s);
                  const out = !v || v.stock <= 0;
                  return (
                    <button key={s} disabled={out} aria-pressed={size === s} onClick={() => { setSize(s); setMsg(null); }} className={chip(size === s, out)}>
                      {s}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-3 rounded-full border-2 border-line px-3 py-1.5" dir="ltr">
              <button aria-label={t("نقصان", "Decrease")} onClick={() => setQty(Math.max(1, qty - 1))} className="h-8 w-8 text-xl font-bold">−</button>
              <span className="w-6 text-center font-bold">{qty}</span>
              <button aria-label={t("زيادة", "Increase")} onClick={() => setQty(Math.min(20, qty + 1))} className="h-8 w-8 text-xl font-bold">+</button>
            </div>
            <button onClick={add} className="btn btn-primary btn-lg flex-1">
              {t("أضف إلى السلة", "Add to cart")}
            </button>
          </div>
          <p role="status" className={`min-h-6 font-bold ${msg?.ok ? "text-green-700" : "text-red-700"}`}>{msg?.text}</p>

          <div className="flex flex-wrap items-center gap-3 rounded-2xl bg-purple-soft p-4">
            <div className="min-w-48 flex-1">
              <b className="block text-purple">{t("عندك محل؟", "Own a shop?")}</b>
              <span className="text-[15px]">{t("سعر الجملة لهذا المنتج بيظهر لتجار الجملة بعد الدخول بحسابهم.", "Traders see this product's wholesale price after signing in.")}</span>
            </div>
            <Link href="/wholesale" className="font-bold text-purple">{t("دخول التجار ←", "Traders' sign in →")}</Link>
          </div>

          <ul className="flex flex-col gap-2 rounded-2xl bg-mist p-4 text-[15px]">
            <li>{t("توصيل لكل المناطق، الرسوم تظهر عند إتمام الطلب", "Delivery everywhere, fee shown at checkout")}</li>
            <li>{t("الدفع عند الاستلام", "Cash on delivery")}</li>
            <li><Link href="/refund-returns" className="underline">{t("سياسة التبديل والإرجاع", "Exchange & return policy")}</Link></li>
          </ul>

          {product.description && (
            <div className="border-t border-line pt-5">
              <h2 className="mb-2 text-lg font-bold text-navy">{t("الوصف", "Description")}</h2>
              <p className="leading-8 text-muted">{t(product.description, product.descriptionEn)}</p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
