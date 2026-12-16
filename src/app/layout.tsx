import type { Metadata } from "next";
import { LangSync } from "@/lib/i18n";
import { CartDrawer } from "@/components/store/cart";
import "./globals.css";

export const metadata: Metadata = {
  title: "معرض الأديب | عالم التوفير للكوزمتكس ومواد التنظيف",
  description:
    "مكياج وعناية وعطور ومواد تنظيف وشنط وإكسسوارات. مفرق للبيت وجملة للمحلات، توصيل لكل المناطق والدفع عند الاستلام.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ar" dir="rtl">
      <body className="min-h-screen antialiased">
        <LangSync />
        {children}
        <CartDrawer />
      </body>
    </html>
  );
}
