// Shared catalog types and helpers (safe to import from client components).

export type Category = { id: string; slug: string; name: string; nameEn: string | null };

export type StoreProduct = {
  id: string;
  slug: string;
  name: string;
  nameEn: string | null;
  price: number | null;
  salePrice: number | null;
  isNew: boolean;
  image: string | null;
};

export type Variant = {
  id: string;
  size: string | null;
  color: string | null;
  colorHex: string | null;
  price: number;
  salePrice: number | null;
  stock: number;
};

export type ProductDetail = {
  id: string;
  slug: string;
  name: string;
  nameEn: string | null;
  description: string | null;
  descriptionEn: string | null;
  isNew: boolean;
  category: Category | null;
  images: { url: string; color: string | null }[];
  variants: Variant[];
};

/** Store menu: the six departments seeded in adeeb_categories. */
export const MENU: { label: string; en: string; href: string }[] = [
  { label: "كل المنتجات", en: "All products", href: "/shop" },
  { label: "مكياج", en: "Makeup", href: "/c/makeup" },
  { label: "عناية بالبشرة", en: "Skincare", href: "/c/skincare" },
  { label: "مواد تنظيف", en: "Cleaning", href: "/c/cleaning" },
  { label: "عطور", en: "Fragrance", href: "/c/fragrance" },
  { label: "شنط", en: "Bags", href: "/c/bags" },
  { label: "إكسسوارات", en: "Accessories", href: "/c/accessories" },
];

/** Home-page department tiles: colour, soft background and icon path follow the logo squares. */
export const CATEGORY_TILES: { label: string; en: string; href: string; hint: string; hintEn: string; color: string; soft: string; icon: string; d: string; dark?: boolean }[] = [
  { label: "مكياج", en: "Makeup", href: "/c/makeup", icon: "text-brand", hint: "أحمر شفاه، بودرة، ماسكرا", hintEn: "Lipstick, powder, mascara", color: "bg-brand", soft: "bg-pink-soft", d: "M9 3h6v6H9zM8 9h8v12H8z" },
  { label: "عناية بالبشرة", en: "Skincare", href: "/c/skincare", icon: "text-brand", hint: "كريمات، سيروم، غسول", hintEn: "Creams, serums, cleansers", color: "bg-brand", soft: "bg-pink-soft", d: "M8 7h8v14H8zM10 3h4v4h-4z" },
  { label: "مواد تنظيف", en: "Cleaning", href: "/c/cleaning", icon: "text-purple", hint: "جلي، أرضيات، غسيل، معقمات", hintEn: "Dish, floor, laundry, sanitiser", color: "bg-purple", soft: "bg-purple-soft", d: "M8 4h6l2 4H8zM8 8h8v13H8zM16 6l4-2" },
  { label: "عطور", en: "Fragrance", href: "/c/fragrance", icon: "text-orange", hint: "رجالي، نسائي، معطرات جو", hintEn: "Men, women, air fresheners", color: "bg-orange", soft: "bg-peach", d: "M12 8a6 6 0 100 12 6 6 0 000-12zM10 8V5h4v3", dark: true },
  { label: "شنط", en: "Bags", href: "/c/bags", icon: "text-[#b7a43a]", hint: "يد، ظهر، محافظ", hintEn: "Handbags, backpacks, wallets", color: "bg-yellow", soft: "bg-yellow-soft", d: "M5 9h14l-1 11H6zM9 9a3 3 0 016 0", dark: true },
  { label: "إكسسوارات", en: "Accessories", href: "/c/accessories", icon: "text-navy", hint: "ساعات، إكسسوار شعر، أطقم", hintEn: "Watches, hair accessories, sets", color: "bg-navy", soft: "bg-mist", d: "M12 5a7 7 0 100 14 7 7 0 000-14zM12 9v3l2 2" },
];

export function formatPrice(value: number | null) {
  if (value === null) return "—";
  return `₪ ${new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 }).format(value)}`;
}
