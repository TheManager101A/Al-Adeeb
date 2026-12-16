"use client";

import { useEffect, useSyncExternalStore } from "react";
import { HE } from "@/lib/he";

export type Lang = "ar" | "en" | "he";
export const LANGS: { id: Lang; label: string; short: string }[] = [
  { id: "ar", label: "العربية", short: "ع" },
  { id: "en", label: "English", short: "EN" },
  { id: "he", label: "עברית", short: "עב" },
];
const listeners = new Set<() => void>();

function read(): Lang {
  try {
    const v = localStorage.getItem("lang");
    return v === "en" || v === "he" ? v : "ar";
  } catch {
    return "ar";
  }
}

export const langStore = {
  subscribe(cb: () => void) {
    listeners.add(cb);
    return () => { listeners.delete(cb); };
  },
  getSnapshot: read,
  getServerSnapshot: (): Lang => "ar",
  set(l: Lang) {
    try { localStorage.setItem("lang", l); } catch { /* private mode */ }
    listeners.forEach((f) => f());
  },
};

export function useLang(): Lang {
  return useSyncExternalStore(langStore.subscribe, langStore.getSnapshot, langStore.getServerSnapshot);
}

/** Text for a language. Hebrew comes from `he`, else the Hebrew dictionary (keyed by the English text), else Arabic. */
function pick(l: Lang, ar: string, en?: string | null, he?: string | null) {
  if (l === "en") return en || ar;
  if (l === "he") return he || (en ? HE[en] : undefined) || HE[ar] || ar;
  return ar;
}

/** Pick a string for the current language: const t = useT(); t("عربي", "English", "עברית"). */
export function useT() {
  const l = useLang();
  return (ar: string, en?: string | null, he?: string | null) => pick(l, ar, en, he);
}

/** Inline text that follows the language; usable from server and client components. */
export function T({ ar, en, he }: { ar: string; en?: string | null; he?: string | null }) {
  const l = useLang();
  return <>{pick(l, ar, en, he)}</>;
}

/** Keeps <html lang/dir> in step with the chosen language (Arabic and Hebrew read right to left). */
export function LangSync() {
  const l = useLang();
  useEffect(() => {
    document.documentElement.lang = l;
    document.documentElement.dir = l === "en" ? "ltr" : "rtl";
  }, [l]);
  return null;
}

/** Language menu: a globe button that opens the three languages. */
export function LangSwitch() {
  const l = useLang();
  const current = LANGS.find((x) => x.id === l) ?? LANGS[0];
  return (
    <details className="group relative">
      <summary
        aria-label={pick(l, "اللغة", "Language")}
        className="flex min-h-11 cursor-pointer list-none items-center gap-1.5 rounded-xl border border-line px-2.5 font-semibold text-navy transition hover:bg-mist"
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
          <circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c2.5 2.7 3.8 5.7 3.8 9s-1.3 6.3-3.8 9c-2.5-2.7-3.8-5.7-3.8-9s1.3-6.3 3.8-9z" />
        </svg>
        <span className="text-sm">{current.short}</span>
      </summary>
      <ul className="absolute end-0 top-12 z-50 w-40 rounded-2xl border border-line bg-white p-1.5 shadow-xl">
        {LANGS.map((x) => (
          <li key={x.id}>
            <button
              type="button"
              lang={x.id}
              aria-pressed={l === x.id}
              onClick={(e) => { langStore.set(x.id); (e.currentTarget.closest("details") as HTMLDetailsElement | null)?.removeAttribute("open"); }}
              className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-start font-semibold ${l === x.id ? "bg-pink-soft text-brand-deep" : "text-navy hover:bg-mist"}`}
            >
              {x.label}
              {l === x.id && <span aria-hidden="true">✓</span>}
            </button>
          </li>
        ))}
      </ul>
    </details>
  );
}
