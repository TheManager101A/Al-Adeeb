"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

/** One stroke icon per admin section (falls back to a rounded square). */
const ICONS: Record<string, string> = {
  "/admin": "M4 13h6V4H4zM14 20h6v-9h-6zM4 20h6v-3H4zM14 7h6V4h-6z",
  "/admin/orders": "M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6",
  "/admin/products": "M3 8l9-5 9 5-9 5zM3 8v8l9 5 9-5V8",
  "/admin/traders": "M3 9l9-5 9 5v10H3zM9 19v-6h6v6",
  "/admin/invoices": "M7 3h10v18H7zM10 8h4M10 12h4M10 16h2",
  "/admin/pos": "M4 5h16v10H4zM8 19h8M12 15v4",
  "/admin/cash": "M3 7h18v10H3zM12 9.5a2.5 2.5 0 100 5 2.5 2.5 0 000-5",
  "/admin/purchases": "M5 8h14l-1 12H6zM9 8a3 3 0 016 0",
  "/admin/suppliers": "M3 7h11v9H3zM14 10h4l3 3v3h-7",
  "/admin/stock-count": "M9 4h6v3H9zM6 6h12v15H6zM9 12l2 2 4-4",
  "/admin/employees": "M9 8a3 3 0 106 0 3 3 0 00-6 0M4 20c0-3 3-5 8-5s8 2 8 5",
  "/admin/reports": "M4 20V10M10 20V4M16 20v-7M22 20H2",
  "/admin/staff": "M12 3l7 4v5c0 5-3 8-7 9-4-1-7-4-7-9V7z",
  "/admin/categories": "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z",
  "/admin/banners": "M3 5h18v14H3zM3 15l5-5 5 5 3-3 5 5",
  "/admin/settings": "M12 9a3 3 0 100 6 3 3 0 000-6zM4 12h2M18 12h2M12 4v2M12 18v2",
};

export function NavLinks({ items }: { items: { href: string; label: string }[] }) {
  const path = usePathname();
  return (
    <nav className="grid grid-cols-2 gap-1 sm:grid-cols-3 md:flex md:flex-col" aria-label="قائمة الإدارة">
      {items.map((n) => {
        const active = n.href === "/admin" ? path === "/admin" : path.startsWith(n.href);
        return (
          <Link
            key={n.href}
            href={n.href}
            aria-current={active ? "page" : undefined}
            className={`flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 font-semibold transition ${active ? "bg-brand font-bold text-white" : "text-[#d9d6e6] hover:bg-white/10 hover:text-white"}`}
          >
            <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={ICONS[n.href] ?? "M4 4h16v16H4z"} /></svg>
            {n.label}
          </Link>
        );
      })}
    </nav>
  );
}
