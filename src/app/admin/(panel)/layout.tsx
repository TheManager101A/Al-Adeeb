import Link from "next/link";
import { NavLinks } from "@/components/admin/nav-links";
import { Suspense } from "react";
import { signOut } from "@/app/admin/actions";
import { Logo } from "@/components/store/brand";
import { ROLE_LABEL, requireStaff, type Role } from "@/lib/auth";

const NAV: { href: string; label: string; roles: Role[] }[] = [
  { href: "/admin", label: "لوحة التحكم", roles: ["owner", "accountant"] },
  { href: "/admin/orders", label: "الطلبات", roles: ["owner", "accountant"] },
  { href: "/admin/products", label: "المخزون", roles: ["accountant"] },
  { href: "/admin/traders", label: "تجار الجملة", roles: ["owner", "accountant"] },
  { href: "/admin/invoices", label: "الفواتير", roles: ["owner", "accountant"] },
  { href: "/admin/pos", label: "نقطة البيع", roles: ["owner", "cashier"] },
  { href: "/admin/cash", label: "الصندوق", roles: ["owner", "cashier"] },
  { href: "/admin/purchases", label: "المشتريات", roles: ["owner", "accountant"] },
  { href: "/admin/suppliers", label: "الموردون", roles: ["owner", "accountant"] },
  { href: "/admin/stock-count", label: "الجرد", roles: ["owner", "accountant"] },
  { href: "/admin/employees", label: "الموظفون والدوام", roles: ["owner", "accountant"] },
  { href: "/admin/reports", label: "التقارير", roles: ["owner", "accountant"] },
  { href: "/admin/staff", label: "حسابات الدخول", roles: ["owner"] },
];

const STORE_NAV = [
  { href: "/admin/products", label: "المنتجات والأسعار" },
  { href: "/admin/categories", label: "الأقسام" },
  { href: "/admin/banners", label: "البانرات" },
  { href: "/admin/settings", label: "إعدادات المتجر" },
];

async function Shell({ children }: { children: React.ReactNode }) {
  const staff = await requireStaff();
  const home = staff.role === "cashier" ? "/admin/pos" : "/admin";
  return (
    <div className="flex min-h-screen flex-col bg-[#f6f4f9] md:flex-row">
      <aside className="print:hidden flex flex-col gap-4 bg-navy p-4 text-white md:w-[264px] md:min-h-screen md:shrink-0 md:gap-5 md:p-5">
        <div className="flex items-center justify-between gap-3 md:flex-col md:items-stretch md:gap-2"><Logo rounded size="sm" href={home} /><p className="px-1 text-[13px] font-semibold text-cream">نظام الإدارة والمحاسبة</p></div>
        <details className="group md:hidden">
          <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between rounded-xl bg-white/10 px-4 font-semibold">
            القائمة
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true" className="transition group-open:rotate-180"><path d="M6 9l6 6 6-6" /></svg>
          </summary>
          <div className="mt-3 flex flex-col gap-4">
        <NavLinks items={NAV.filter((n) => n.roles.includes(staff.role)).map(({ href, label }) => ({ href, label }))} />
          {staff.role === "owner" && (
            <div className="flex flex-col gap-1 border-t border-navy-2 pt-4">
              <p className="px-3.5 pb-1 text-sm font-bold text-cream">إدارة المتجر</p>
              <NavLinks items={STORE_NAV} />
            </div>
          )}
            <div className="flex flex-wrap items-center gap-3 border-t border-navy-2 pt-4 text-sm">
              <span className="font-bold">{staff.fullName} · {ROLE_LABEL[staff.role]}</span>
              <form action={signOut}><button className="btn btn-light btn-sm">خروج</button></form>
              <Link href="/" className="text-white underline">عرض المتجر</Link>
              <p dir="ltr" className="mt-2 w-full border-t border-navy-2 pt-3 text-start text-xs text-white/90">Designed &amp; built by <a href="https://themanager101.com/ar#top" target="_blank" rel="noopener noreferrer" className="font-extrabold text-cream underline-offset-4 hover:underline">The Manager</a></p>
            </div>
          </div>
        </details>
        <div className="hidden flex-col gap-5 md:flex">
        <NavLinks items={NAV.filter((n) => n.roles.includes(staff.role)).map(({ href, label }) => ({ href, label }))} />
          {staff.role === "owner" && (
            <div className="flex flex-col gap-1 border-t border-navy-2 pt-4">
              <p className="px-3.5 pb-1 text-sm font-bold text-cream">إدارة المتجر</p>
              <NavLinks items={STORE_NAV} />
            </div>
          )}
          </div>
        <div className="mt-auto hidden flex-col gap-2 border-t border-navy-2 pt-4 text-sm md:flex">
          <span className="font-bold">{staff.fullName} · {ROLE_LABEL[staff.role]}</span>
          <span dir="ltr" className="text-start text-white">{staff.email}</span>
          <form action={signOut}><button className="btn btn-light btn-sm">خروج</button></form>
          <Link href="/" className="text-white underline">عرض المتجر</Link>
          <p dir="ltr" className="mt-2 border-t border-navy-2 pt-3 text-start text-xs text-white/90">Designed &amp; built by <a href="https://themanager101.com/ar#top" target="_blank" rel="noopener noreferrer" className="font-extrabold text-cream underline-offset-4 hover:underline">The Manager</a></p>
        </div>
      </aside>
      <div className="min-w-0 flex-1 p-3 sm:p-4 md:p-8">{children}</div>
    </div>
  );
}

export default function PanelLayout({ children }: { children: React.ReactNode }) {
  return <Suspense fallback={<div className="min-h-screen bg-[#f6f4f9]" />}><Shell>{children}</Shell></Suspense>;
}
