import type { Metadata } from "next";
import { CheckoutForm } from "@/components/store/checkout-form";
import { Suspense } from "react";
import { getStoreSettings } from "@/lib/settings";
import { T } from "@/lib/i18n";
import { PageTitle, StoreShell } from "@/components/store/shell";

export const metadata: Metadata = { title: "إتمام الطلب | معرض الأديب" };

async function Form() {
  const { zones, freeOver } = await getStoreSettings();
  return <CheckoutForm zones={zones} freeOver={freeOver} />;
}

export default function CheckoutPage() {
  return (
    <StoreShell>
      <PageTitle crumbs={[{ label: "الرئيسية", en: "Home", href: "/" }, { label: "إتمام الطلب", en: "Checkout" }]}><T ar="إتمام الطلب" en="Checkout" /></PageTitle>
      <section className="mx-auto max-w-[1320px] px-4 py-10 md:px-6">
        <Suspense fallback={<div className="h-64" />}><Form /></Suspense>
      </section>
    </StoreShell>
  );
}
