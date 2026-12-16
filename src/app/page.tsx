import { ProductRow } from "@/components/store/product";
import { CategoryTiles, Hero, PromoBanners, ValueStrip, WholesaleBand } from "@/components/store/sections";
import { StoreShell } from "@/components/store/shell";
import { T } from "@/lib/i18n";
import { getBanners } from "@/lib/settings";
import { getCategory, getCategoryProducts, getLatestProducts } from "@/lib/store";

async function CleaningRow() {
  const category = await getCategory("cleaning");
  const products = category ? await getCategoryProducts(category.id) : [];
  if (!products.length) return null;
  return (
    <ProductRow
      title={<><T ar="نظافة بيتك" en="A clean home" /> <span className="text-purple"><T ar="بأقل سعر" en="for less" /></span></>}
      href="/c/cleaning"
      linkLabel={<T ar="كل مواد التنظيف" en="All cleaning products" />}
      products={products.slice(0, 5)}
    />
  );
}

export default async function Home() {
  const [latest, banners] = await Promise.all([getLatestProducts(10), getBanners()]);
  return (
    <StoreShell>
      <Hero banner={banners.find((b) => b.placement === "hero")} picks={latest.slice(0, 4)} />
      <CategoryTiles />
      <ProductRow title={<T ar="وصل حديثًا" en="Just arrived" />} href="/shop" products={latest.slice(0, 5)} />
      <WholesaleBand />
      <PromoBanners banners={banners.filter((b) => b.placement === "promo")} />
      <CleaningRow />
      <ValueStrip />
    </StoreShell>
  );
}
