import type { Metadata } from "next";
import { ProductGrid } from "@/components/store/grid";
import { PageTitle, StoreShell } from "@/components/store/shell";
import { T } from "@/lib/i18n";
import { getAllProducts } from "@/lib/store";

export const metadata: Metadata = { title: "كل المنتجات | معرض الأديب" };

export default async function ShopPage() {
  const products = await getAllProducts();
  return (
    <StoreShell>
      <PageTitle crumbs={[{ label: "الرئيسية", en: "Home", href: "/" }, { label: "كل المنتجات", en: "All products" }]}><T ar="كل المنتجات" en="All products" /></PageTitle>
      <section className="w-full px-4 py-10 md:px-8 xl:px-12">
        <ProductGrid products={products} />
      </section>
    </StoreShell>
  );
}
