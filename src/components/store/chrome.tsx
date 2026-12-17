import Link from "next/link";
import { MENU } from "@/lib/catalog";
import { LangSwitch, T } from "@/lib/i18n";
import { Logo } from "./brand";
import { CartButton } from "./cart";
import { SearchField } from "./search-field";

const Facebook = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M14 8h3V4h-3a4 4 0 00-4 4v3H7v4h3v6h4v-6h3l1-4h-4V8z" />
  </svg>
);
const Instagram = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
    <rect x="3" y="3" width="18" height="18" rx="5" />
    <circle cx="12" cy="12" r="4" />
  </svg>
);

const TikTok = () => (
  <svg width="19" height="19" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M16.6 3c.4 2.2 1.8 3.7 4 3.9v3.2c-1.5.1-2.8-.3-4-1.1v6.3c0 3.6-2.7 5.7-5.6 5.7A5.5 5.5 0 015.5 15.5c0-3.4 3-5.9 6.4-5.3v3.3c-1.6-.4-3.1.6-3.1 2.1 0 1.2 1 2.2 2.2 2.2 1.4 0 2.3-.9 2.3-2.6V3h3.3z" />
  </svg>
);

/** Facebook, Instagram and TikTok (links are set once the store pages exist). */
export function Socials({ className = "", dark = false }: { className?: string; dark?: boolean }) {
  const c = dark
    ? "flex h-10 w-10 items-center justify-center rounded-full bg-navy-2 text-white hover:bg-brand"
    : "flex h-10 w-10 items-center justify-center rounded-xl text-navy hover:bg-mist hover:text-brand";
  return (
    <div className={`items-center gap-0.5 ${className}`}>
      <a href="#" aria-label="Facebook" className={c}><Facebook /></a>
      <a href="#" aria-label="Instagram" className={c}><Instagram /></a>
      <a href="#" aria-label="TikTok" className={c}><TikTok /></a>
    </div>
  );
}

const iconBtn =
  "flex h-11 w-11 items-center justify-center rounded-xl text-navy transition hover:bg-mist";

const SearchIcon = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="M20 20l-4-4" /></svg>
);

export function Header({ logo }: { logo?: React.ReactNode }) {
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-white/95 backdrop-blur">
      <div className="w-full flex flex-wrap items-center gap-3 px-3 py-2.5 sm:gap-5 sm:px-4 md:px-8 xl:px-12">
        {logo ?? <Logo />}
        <form action="/search" role="search" className="order-3 flex min-h-12 w-full min-w-0 items-center gap-2 rounded-2xl bg-mist px-4 text-muted md:order-none md:w-auto md:flex-1 md:basis-40">
          <SearchIcon />
          <label htmlFor="site-q" className="sr-only"><T ar="بحث" en="Search" /></label>
          <SearchField />
        </form>
        <div className="ms-auto flex shrink-0 items-center gap-1 md:ms-0">
          <Socials className="hidden xl:flex" />
          <LangSwitch />
          <Link href="/account" className="hidden min-h-11 items-center gap-2 whitespace-nowrap rounded-xl px-3 font-semibold text-navy hover:bg-mist sm:flex">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="8" r="4" /><path d="M4 21c1-4 4-6 8-6s7 2 8 6" /></svg>
            <T ar="حسابي" en="Account" />
          </Link>
          <Link href="/account" aria-label="حسابي" className={`${iconBtn} sm:hidden`}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="8" r="4" /><path d="M4 21c1-4 4-6 8-6s7 2 8 6" /></svg>
          </Link>
          <Link href="/wholesale" className="hidden min-h-11 items-center whitespace-nowrap rounded-xl bg-purple-soft px-3.5 font-semibold text-purple hover:bg-purple hover:text-white lg:flex">
            <T ar="دخول التجار" en="Traders" />
          </Link>
          <Link href="/wishlist" aria-label="المفضلة" className={`${iconBtn} hidden sm:flex`}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden="true"><path d="M12 20s-7-4.5-7-10a4 4 0 017-2.6A4 4 0 0119 10c0 5.5-7 10-7 10z" /></svg>
          </Link>
          <CartButton className="flex h-12 w-12 items-center justify-center rounded-xl bg-brand text-white transition hover:bg-brand-deep" />
          <details className="group relative lg:hidden">
            <summary aria-label="القائمة" className={`${iconBtn} cursor-pointer list-none`}>
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" /></svg>
            </summary>
            <nav className="absolute end-0 top-14 z-40 w-64 rounded-2xl border border-line bg-white p-3 shadow-xl">
              {MENU.map((m) => (
                <Link key={m.href} href={m.href} className="block rounded-xl px-4 py-3 font-semibold text-navy hover:bg-mist">
                  <T ar={m.label} en={m.en} />
                </Link>
              ))}
              <Link href="/wholesale" className="mt-1 block rounded-xl bg-purple-soft px-4 py-3 font-semibold text-purple"><T ar="دخول التجار" en="Traders" /></Link>
              <Socials className="mt-2 flex justify-center border-t border-line pt-2" />
            </nav>
          </details>
        </div>
      </div>
      <nav aria-label="الأقسام" className="w-full hidden flex-wrap gap-1.5 px-4 pb-3 text-[15px] font-medium md:px-8 lg:flex xl:px-12">
        {MENU.map((m, i) => (
          <Link key={m.href} href={m.href} className={`rounded-full px-4 py-1.5 transition ${i === 0 ? "bg-navy text-white hover:bg-brand" : "text-navy hover:bg-mist"}`}>
            <T ar={m.label} en={m.en} />
          </Link>
        ))}
      </nav>
    </header>
  );
}

export function Footer({ phone, address, hours }: { phone?: string; address?: string; hours?: string }) {
  const col = "flex flex-col gap-2.5 text-[15px] text-[#d9d6e6]";
  const title = "font-display text-[17px] font-bold text-white";
  return (
    <footer className="bg-navy">
      <div className="w-full flex flex-wrap gap-10 px-4 pb-7 pt-12 md:px-8 xl:px-12">
        <div className="flex min-w-[min(18rem,100%)] flex-[2] flex-col items-start gap-3.5 text-[#d9d6e6]">
          <Logo rounded />
          <p className="max-w-sm leading-7"><T ar="معرض الأديب للكوزمتكس ومواد التنظيف. مفرق للبيت وجملة للمحلات." en="Al-Adeeb cosmetics and cleaning products. Retail for homes, wholesale for shops." /></p>
          <Socials dark className="flex gap-1.5" />
        </div>
        <div className={`${col} min-w-[min(10rem,100%)] flex-1`}>
          <span className={title}><T ar="الأقسام" en="Departments" /></span>
          {MENU.slice(1).map((m) => (
            <Link key={m.href} href={m.href} className="hover:text-white"><T ar={m.label} en={m.en} /></Link>
          ))}
        </div>
        <div className={`${col} min-w-40 flex-1`}>
          <span className={title}><T ar="حسابات" en="Accounts" /></span>
          <Link href="/account" className="hover:text-white"><T ar="حسابي وطلباتي" en="My account & orders" /></Link>
          <Link href="/wholesale" className="hover:text-white"><T ar="بوابة تجار الجملة" en="Wholesale portal" /></Link>
          <Link href="/wholesale/apply" className="hover:text-white"><T ar="طلب حساب تاجر" en="Apply for a trader account" /></Link>
          <Link href="/track" className="hover:text-white"><T ar="تتبّع طلبيتك" en="Track your order" /></Link>
          <Link href="/account" className="hover:text-white"><T ar="دخول الموظفين" en="Staff sign in" /></Link>
        </div>
        <div className={`${col} min-w-[min(11rem,100%)] flex-1`}>
          <span className={title}><T ar="تواصل معنا" en="Contact us" /></span>
          {address && <span>{address}</span>}
          {phone && <a dir="ltr" href={`tel:${phone}`} className="text-start hover:text-white">{phone}</a>}
          {hours && <span>{hours}</span>}
          <Link href="/privacy-policy" className="hover:text-white"><T ar="سياسة الخصوصية" en="Privacy policy" /></Link>
          <Link href="/refund-returns" className="hover:text-white"><T ar="سياسة التبديل والإرجاع" en="Exchange & return policy" /></Link>
        </div>
      </div>
      <div className="w-full flex flex-wrap justify-between gap-2 border-t border-navy-2 px-4 py-4 text-sm text-[#d9d6e6] md:px-8 xl:px-12">
        <span>© 2026 <T ar="معرض الأديب" en="Al-Adeeb" /></span>
        <span dir="ltr">Designed &amp; built by <a href="https://themanager101.com/ar#top" target="_blank" rel="noopener noreferrer" className="font-bold text-cream underline-offset-4 hover:underline">The Manager</a></span>
      </div>
    </footer>
  );
}

export function WhatsAppFab({ number }: { number?: string }) {
  return (
    <a
      href={`https://wa.me/${number}`}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="تواصل عبر واتساب"
      className="fixed bottom-6 start-6 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-[#25D366] shadow-lg transition hover:scale-105"
    >
      <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M4 20l1.3-4A8 8 0 118 18.7L4 20z" />
        <path d="M9 9c0 3 3 6 6 6l1.5-1.5-2-1-1 .8c-1-.4-2-1.4-2.4-2.4l.8-1-1-2L9 9z" fill="#fff" stroke="none" />
      </svg>
    </a>
  );
}
