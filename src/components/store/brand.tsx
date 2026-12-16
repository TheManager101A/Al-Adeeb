import Image from "next/image";
import Link from "next/link";

/**
 * The house roof from the Al-Adeeb logo, used as the brand motif
 * (empty states, placeholders, section titles). Kept under the old name so every caller still works.
 */
export function Hanger({
  className = "",
  stroke = "currentColor",
  strokeWidth = 6,
}: {
  className?: string;
  stroke?: string;
  strokeWidth?: number;
}) {
  return (
    <svg
      viewBox="0 0 100 80"
      fill="none"
      stroke={stroke}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M10 40L50 8l40 32M22 31v41h56V31M50 30v42M22 51h56" />
    </svg>
  );
}

/** Four squares in the logo colours, a small brand mark for titles. */
export function BrandDots({ className = "" }: { className?: string }) {
  return (
    <span aria-hidden="true" className={`grid grid-cols-2 gap-[3px] ${className}`}>
      <i className="h-2.5 w-2.5 rounded-[3px] bg-orange" />
      <i className="h-2.5 w-2.5 rounded-[3px] bg-yellow" />
      <i className="h-2.5 w-2.5 rounded-[3px] bg-purple" />
      <i className="h-2.5 w-2.5 rounded-[3px] bg-brand" />
    </span>
  );
}

/** The full logo (house + "عالم التوفير" wordmark). Its colours need a light background. */
export function Logo({ size = "md", rounded = false, href = "/" }: { size?: "md" | "sm"; rounded?: boolean; href?: string }) {
  const dim = size === "md" ? "h-14 sm:h-16" : "h-12";
  return (
    <Link
      href={href}
      aria-label="معرض الأديب — عالم التوفير"
      className={`flex shrink-0 items-center ${rounded ? "rounded-2xl bg-white px-3 py-2" : ""}`}
    >
      <Image
        src="/brand/adeeb-logo.png"
        alt="معرض الأديب — عالم التوفير"
        width={164}
        height={134}
        priority
        className={`${dim} w-auto object-contain`}
      />
    </Link>
  );
}

export function SectionTitle({
  children,
  href,
  linkLabel,
}: {
  children: React.ReactNode;
  href?: string;
  linkLabel?: React.ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="flex items-center gap-3">
        <BrandDots />
        <h2 className="font-display text-2xl font-extrabold text-navy md:text-3xl">{children}</h2>
      </div>
      {href && (
        <Link href={href} className="font-bold text-brand hover:text-brand-deep">
          {linkLabel} <span className="rtl:hidden">→</span><span className="ltr:hidden">←</span>
        </Link>
      )}
    </div>
  );
}
