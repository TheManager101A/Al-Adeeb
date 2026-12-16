"use client";

import { useT } from "@/lib/i18n";

/** Header search box; its placeholder follows the chosen language. */
export function SearchField() {
  const t = useT();
  return (
    <input
      id="site-q"
      name="q"
      type="search"
      placeholder={t("ابحث باسم المنتج أو الماركة…", "Search by product or brand…", "חיפוש לפי מוצר או מותג…")}
      className="min-w-0 flex-1 bg-transparent text-[15px] text-ink outline-none"
    />
  );
}
