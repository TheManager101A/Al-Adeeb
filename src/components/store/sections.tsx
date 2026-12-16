import Image from "next/image";
import Link from "next/link";
import type { Banner } from "@/lib/settings";
import { CATEGORY_TILES } from "@/lib/catalog";
import { T } from "@/lib/i18n";
import type { StoreProduct } from "@/lib/catalog";
import { Hanger } from "./brand";

const QUADS = [
  { bg: "bg-[#f4b04f]", fg: "text-white", shape: "rounded-[28px_28px_8px_28px]", label: "عطور", en: "Fragrance", href: "/c/fragrance" },
  { bg: "bg-[#f1dc52]", fg: "text-white", shape: "rounded-[28px_28px_28px_8px]", label: "تلميع وزجاج", en: "Glass & shine", href: "/c/cleaning" },
  { bg: "bg-[#7f45a3]", fg: "text-white", shape: "rounded-[28px_8px_28px_28px]", label: "مواد تنظيف", en: "Cleaning", href: "/c/cleaning" },
  { bg: "bg-[#e0508e]", fg: "text-white", shape: "rounded-[8px_28px_28px_28px]", label: "مكياج", en: "Makeup", href: "/c/makeup" },
];

/** Hero: copy on one side, the logo's four coloured squares (with product photos when there are any) on the other. */
export function Hero({ banner, picks = [] }: { banner?: Banner; picks?: StoreProduct[] }) {
  return (
    <section className="w-full flex flex-wrap items-center gap-8 px-4 pb-6 pt-6 md:gap-10 md:px-8 xl:px-12 md:pt-12">
      <div className="flex min-w-[min(20rem,100%)] flex-1 flex-col items-start gap-5">
        <span className="rounded-full bg-yellow-soft px-4 py-1.5 text-sm font-semibold text-navy"><T ar="مفرق للبيت · جملة للمحلات" en="Retail for homes · Wholesale for shops" /></span>
        <h1 className="font-display text-[2rem] font-extrabold leading-[1.3] text-navy sm:text-5xl lg:text-[3.4rem]">
          <T ar="كل ما يلزم بيتك وجمالك" en="Everything for your home and beauty" /><br />
          <span className="text-brand"><T ar="بسعر التوفير" en="at saving prices" /></span>
        </h1>
        <p className="max-w-xl text-base leading-8 text-muted sm:text-lg">
          <T ar="مكياج وعناية وعطور ومواد تنظيف وشنط وإكسسوارات، في مكان واحد. اطلب من البيت وبيوصلك لباب الدار، ولو عندك محل ادخل بحساب الجملة وشوف أسعارك الخاصة." en="Makeup, skincare, fragrance, cleaning products, bags and accessories in one place. Order from home and we deliver to your door; shop owners sign in to see their wholesale prices." />
        </p>
        <div className="flex w-full flex-wrap gap-3 sm:w-auto [&>a]:flex-1 sm:[&>a]:flex-none">
          <Link href="/shop" className="btn btn-primary btn-lg whitespace-nowrap max-sm:px-4 max-sm:text-base"><T ar="تسوّق الآن" en="Shop now" /></Link>
          <Link href="/wholesale" className="btn btn-secondary btn-lg whitespace-nowrap max-sm:px-4 max-sm:text-base"><T ar="أنا تاجر — أسعار الجملة" en="I'm a trader — wholesale prices" /></Link>
        </div>
      </div>
      <div className="grid w-full min-w-[min(18rem,100%)] max-w-[560px] flex-1 2xl:max-w-[720px] grid-cols-2 gap-2.5 sm:gap-3.5">
        {banner ? (
          <Link href={banner.href ?? "/shop"} className="relative col-span-2 aspect-[16/10] overflow-hidden rounded-[28px] bg-mist">
            <Image src={banner.image} alt={banner.title ?? ""} fill sizes="(min-width:768px) 40vw, 90vw" className="object-cover" priority />
          </Link>
        ) : (
          QUADS.map((q, i) => (
            <Link key={q.label} href={q.href} className={`relative aspect-[4/3] overflow-hidden transition hover:-translate-y-0.5 sm:aspect-square ${q.shape} ${q.bg}`}>
              {picks[i]?.image ? (
                <Image src={picks[i].image!} alt="" fill sizes="(min-width:768px) 20vw, 45vw" className="object-cover" />
              ) : (
                <Hanger className={`absolute inset-0 m-auto h-[42%] w-[42%] opacity-80 ${q.fg}`} strokeWidth={4} />
              )}
              <span className="absolute bottom-3.5 start-3.5 rounded-full bg-white/90 px-3.5 py-1 text-sm font-semibold text-navy"><T ar={q.label} en={q.en} /></span>
            </Link>
          ))
        )}
      </div>
    </section>
  );
}

export function CategoryTiles() {
  return (
    <section className="w-full px-4 pt-6 md:px-8 xl:px-12">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {CATEGORY_TILES.map((c) => (
          <Link key={c.href} href={c.href} className={`flex flex-col gap-2 rounded-[20px] p-4 transition hover:-translate-y-0.5 sm:p-5 ${c.soft}`}>
            <span className={`flex h-12 w-12 items-center justify-center rounded-2xl ${c.color} ${c.dark ? "text-navy" : "text-white"}`}>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={c.d} /></svg>
            </span>
            <b className="font-display text-base text-navy sm:text-lg"><T ar={c.label} en={c.en} /></b>
            <span className="text-sm text-muted"><T ar={c.hint} en={c.hintEn} /></span>
          </Link>
        ))}
      </div>
    </section>
  );
}

/** Dark band that explains wholesale accounts. */
export function WholesaleBand() {
  const steps = [
    { n: "1", c: "text-yellow", ar: "تقدّم طلب حساب تاجر", en: "Apply for a trader account" },
    { n: "2", c: "text-orange", ar: "تختار البضاعة بأسعار الجملة", en: "Pick goods at wholesale prices" },
    { n: "3", c: "text-[#f28cbb]", ar: "طلبيتك بتوصل للمالك فورًا", en: "Your order reaches the owner at once" },
  ];
  return (
    <section className="w-full px-4 pt-14 md:px-8 xl:px-12">
      <div className="flex flex-wrap items-center justify-between gap-8 rounded-[28px] bg-navy p-6 text-white md:p-10">
        <div className="min-w-[min(20rem,100%)] flex-1">
          <p className="mb-2 font-semibold text-yellow"><T ar="لأصحاب المحلات والبقالات" en="For shop and grocery owners" /></p>
          <h2 className="font-display text-2xl font-extrabold leading-snug sm:text-3xl md:text-4xl"><T ar="عندك محل؟ اطلب بالجملة من حسابك الخاص" en="Own a shop? Order wholesale from your own account" /></h2>
          <p className="mt-3 max-w-xl leading-8 text-[#d6d3e3]"><T ar="الإدارة بتفتحلك حساب ببريد وكلمة سر خاصة فيك. بتشوف أسعار الجملة والكميات بالكرتونة، بتختار طلبيتك وبتوصل مباشرة للمالك." en="We open an account for you with your own email and password. You see wholesale prices and carton sizes, choose your order, and it goes straight to the owner." /></p>
        </div>
        <div className="grid min-w-[min(20rem,100%)] flex-1 grid-cols-1 gap-3 sm:grid-cols-3">
          {steps.map((s) => (
            <div key={s.n} className="flex items-center gap-3 rounded-2xl bg-navy-2 p-4 sm:block">
              <b className={`block font-display text-2xl ${s.c}`}>{s.n}</b>
              <span className="text-[15px]"><T ar={s.ar} en={s.en} /></span>
            </div>
          ))}
          <Link href="/wholesale" className="btn btn-yellow sm:col-span-2"><T ar="دخول بوابة التجار" en="Enter the traders' portal" /></Link>
          <Link href="/wholesale/apply" className="btn border-2 border-white/40 text-white hover:bg-white hover:text-navy"><T ar="طلب حساب تاجر" en="Apply for an account" he="בקשה לחשבון סוחר" /></Link>
        </div>
      </div>
    </section>
  );
}

const PERKS = [
  { title: "توصيل لكل المناطق", en: "Delivery everywhere", text: "الضفة والقدس والداخل", textEn: "West Bank, Jerusalem, inside", c: "#e5007e", d: "M3 7h11v9H3zM14 10h4l3 3v3h-7M7 18a2 2 0 100 .01M17 18a2 2 0 100 .01" },
  { title: "الدفع عند الاستلام", en: "Cash on delivery", text: "ادفع لما توصلك الطلبية", textEn: "Pay when your order arrives", c: "#652583", d: "M3 6h18v12H3zM3 10h18" },
  { title: "منتجات أصلية", en: "Genuine products", text: "من موردين معتمدين", textEn: "From approved suppliers", c: "#b86e00", d: "M12 3l7 4v5c0 5-3 8-7 9-4-1-7-4-7-9V7zM9 12l2 2 4-4" },
  { title: "خدمة على واتساب", en: "WhatsApp support", text: "بنرد عليك بسرعة", textEn: "Quick replies", c: "#1b1b35", d: "M4 5h16v11H8l-4 4z" },
];

export function ValueStrip() {
  return (
    <section className="w-full grid gap-3.5 px-4 py-14 sm:grid-cols-2 md:px-8 xl:px-12 lg:grid-cols-4">
      {PERKS.map((p) => (
        <div key={p.title} className="flex items-center gap-3.5 rounded-[18px] border border-line p-4">
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke={p.c} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={p.d} /></svg>
          <div>
            <div className="font-bold"><T ar={p.title} en={p.en} /></div>
            <div className="text-sm text-muted"><T ar={p.text} en={p.textEn} /></div>
          </div>
        </div>
      ))}
    </section>
  );
}

export function PromoBanners({ banners = [] }: { banners?: Banner[] }) {
  if (!banners.length) return null;
  return (
    <section className="w-full grid gap-5 px-4 pt-14 md:grid-cols-3 md:px-8 xl:px-12">
      {banners.slice(0, 3).map((b) => (
        <Link key={b.id} href={b.href ?? "/shop"} className="relative flex aspect-[4/3] items-end overflow-hidden rounded-[20px] bg-mist p-4">
          <Image src={b.image} alt="" fill sizes="(min-width:768px) 33vw, 90vw" className="object-cover" />
          {b.title && <span className="relative rounded-2xl bg-white px-5 py-3 text-xl font-extrabold text-navy">{b.title}</span>}
        </Link>
      ))}
    </section>
  );
}
