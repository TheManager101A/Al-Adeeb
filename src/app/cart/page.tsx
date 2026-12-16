import type { Metadata } from "next";
import { CartPageContent } from "@/components/store/cart-page";
import { T } from "@/lib/i18n";
import { PageTitle, StoreShell } from "@/components/store/shell";

export const metadata: Metadata = { title: "السلة | معرض الأديب" };

export default function CartPage() {
  return (
    <StoreShell>
      <PageTitle crumbs={[{ label: "الرئيسية", en: "Home", href: "/" }, { label: "السلة", en: "Cart" }]}><T ar="سلة التسوق" en="Shopping cart" /></PageTitle>
      <section className="w-full px-4 py-10 md:px-8 xl:px-12">
        <CartPageContent />
      </section>
    </StoreShell>
  );
}
