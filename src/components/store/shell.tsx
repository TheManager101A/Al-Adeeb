import { Suspense } from "react";
import { T } from "@/lib/i18n";
import { getStoreSettings } from "@/lib/settings";
import { getTrader } from "@/lib/trader";
import { Logo } from "./brand";
import { Footer, Header, WhatsAppFab } from "./chrome";

async function Whats() {
  const { whatsapp } = await getStoreSettings();
  return whatsapp ? <WhatsAppFab number={whatsapp} /> : null;
}

/** Signed-in wholesale traders go back to their own portal from the logo; everyone else to the store home. */
async function HomeLogo() {
  const trader = await getTrader();
  return <Logo href={trader ? "/wholesale" : "/"} />;
}

async function Foot() {
  const s = await getStoreSettings();
  return <Footer phone={s.phone} address={s.address} hours={s.hours} />;
}

export function StoreShell({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Header logo={<Suspense fallback={<Logo />}><HomeLogo /></Suspense>} />
      <main>{children}</main>
      <Suspense fallback={<Footer />}><Foot /></Suspense>
      <Suspense fallback={null}><Whats /></Suspense>
    </>
  );
}

export function PageTitle({ children, crumbs, tone = "pink" }: { children: React.ReactNode; crumbs?: { label: string; en?: string; href?: string }[]; tone?: "pink" | "purple" | "mist" }) {
  const bg = tone === "purple" ? "bg-purple-soft" : tone === "mist" ? "bg-mist" : "bg-pink-soft";
  return (
    <div className={bg}>
      <div className="w-full px-4 py-8 md:px-8 xl:px-12">
        {crumbs && (
          <nav aria-label="مسار التنقل" className="mb-2 flex flex-wrap gap-2 text-sm text-muted">
            {crumbs.map((c, i) => (
              <span key={i} className="flex gap-2">
                {c.href ? <a href={c.href} className="hover:text-brand"><T ar={c.label} en={c.en} /></a> : <span><T ar={c.label} en={c.en} /></span>}
                {i < crumbs.length - 1 && <span>/</span>}
              </span>
            ))}
          </nav>
        )}
        <h1 className="font-display text-3xl font-extrabold text-navy md:text-4xl">{children}</h1>
      </div>
    </div>
  );
}
