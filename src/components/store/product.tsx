import Image from "next/image";
import Link from "next/link";
import { T } from "@/lib/i18n";
import { formatPrice, type StoreProduct } from "@/lib/catalog";
import { Hanger, SectionTitle } from "./brand";
import { WishlistButton } from "./wishlist-button";

function Placeholder({ ratio }: { ratio: string }) {
  return (
    <div className={`flex w-full items-center justify-center bg-mist text-purple/30 ${ratio}`}>
      <Hanger className="h-14 w-16" strokeWidth={4} />
    </div>
  );
}

const roundBtn =
  "flex h-10 w-10 items-center justify-center rounded-full bg-white text-navy shadow-sm transition hover:bg-pink-soft hover:text-brand";

export function ProductCard({
  product,
  fallbackName,
  rich = true,
}: {
  product?: StoreProduct;
  fallbackName?: string;
  rich?: boolean;
}) {
  const ratio = "aspect-[4/5]";
  const discount =
    product && product.salePrice && product.price
      ? Math.round((1 - product.price / product.salePrice) * 100)
      : null;
  return (
    <article className="flex flex-col overflow-hidden rounded-[18px] border border-line bg-white transition hover:-translate-y-0.5 hover:shadow-lg">
      <div className="relative">
        {product?.image ? (
          <Image src={product.image} alt={product.name} width={600} height={750} className={`w-full object-cover ${ratio}`} />
        ) : (
          <Placeholder ratio={ratio} />
        )}
        {discount ? (
          <span dir="ltr" className="absolute end-3 top-3 rounded-full bg-yellow-soft border border-[#e6dca6] px-3 py-1 text-[13px] font-bold text-navy">
            -{discount}%
          </span>
        ) : product?.isNew ? (
          <span className="absolute end-3 top-3 rounded-full bg-yellow-soft border border-[#e6dca6] px-3 py-1 text-[13px] font-bold text-navy"><T ar="جديد" en="New" /></span>
        ) : null}
        {rich && (
          <div className="absolute start-2.5 top-2.5 flex flex-col gap-2">
            {product && <WishlistButton productId={product.id} className={roundBtn} />}
            <button aria-label="نظرة سريعة" className={roundBtn}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" /></svg>
            </button>
          </div>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-2 px-4 pb-4 pt-3.5">
        <Link href={product ? `/p/${product.slug}` : "#"} className="text-[17px] font-bold leading-snug">
          {product ? <T ar={product.name} en={product.nameEn} /> : (fallbackName ?? "اسم المنتج")}
        </Link>
        <div className="flex items-baseline gap-2.5">
          <span className="text-lg font-extrabold text-navy">{product ? formatPrice(product.price) : "₪ [السعر]"}</span>
          {product?.salePrice && (
            <span className="text-[15px] text-muted line-through">{formatPrice(product.salePrice)}</span>
          )}
        </div>
        {rich && (
          <Link
            href={product ? `/p/${product.slug}` : "#"}
            className="btn btn-dark btn-sm mt-1"
          >
            <T ar="عرض المنتج" en="View product" />
          </Link>
        )}
      </div>
    </article>
  );
}

const PLACEHOLDER_NAMES = ["سيروم فيتامين سي", "أحمر شفاه", "سائل جلي", "معطر جو"];

export function ProductRow({
  title,
  href,
  linkLabel,
  products,
  rich = false,
}: {
  title: React.ReactNode;
  href: string;
  linkLabel?: React.ReactNode;
  products: StoreProduct[];
  rich?: boolean;
}) {
  return (
    <section className="mx-auto max-w-[1320px] px-4 pt-14 md:px-6">
      <SectionTitle href={href} linkLabel={linkLabel ?? <T ar="مشاهدة الكل" en="View all" />}>{title}</SectionTitle>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:gap-5 lg:grid-cols-5">
        {products.length
          ? products.map((p) => <ProductCard key={p.id} product={p} rich={rich} />)
          : PLACEHOLDER_NAMES.map((n) => <ProductCard key={n} fallbackName={n} rich={rich} />)}
      </div>
    </section>
  );
}
