# معرض الأديب — Al-Adeeb

متجر إلكتروني للكوزمتكس ومواد التنظيف (مفرق للزبائن وجملة للتجار) مع نظام إدارة ومحاسبة كامل.
Designed & built by **The Manager**.

## What is inside

| Area | Path | Who |
| --- | --- | --- |
| Storefront (retail) | `/`, `/shop`, `/c/[slug]`, `/p/[slug]`, `/cart`, `/checkout`, `/account`, `/track` | Everyone |
| Wholesale portal | `/wholesale`, `/wholesale/orders`, `/wholesale/statement` | Traders (accounts created by the owner) |
| Back office | `/admin/*` | Owner, accountant, cashier |

One sign-in page (`/account`) sends each person to the right place: staff to the admin, traders to the wholesale portal, customers to their account.

- **POS** (`/admin/pos`): barcode scanner or name search, retail or wholesale prices, cash / card / credit on a trader's account. Needs an open register (`/admin/cash`).
- **Products** (`/admin/products`): each option (size, shade) has its own barcode, retail price, wholesale price, VIP wholesale price and carton size.
- **Traders** (`/admin/traders`): the owner opens trader accounts (email + temporary password), sets the credit limit and price list, records payments, sees each trader's statement.
- **Purchases, suppliers, stock count, employees, reports, expenses**.

## Stack

Next.js 16 (App Router, cache components) · Tailwind CSS 4 · Supabase (Postgres, Auth, Storage) · Vercel.

## Database

The app uses the **basha-donuts** Supabase project (`xgwysrsabskzinsjytdw`). Every Al-Adeeb object is prefixed `adeeb_`
(tables, functions, enums) and product photos live in the `adeeb-products` storage bucket, so nothing touches Basha Donuts' data.

- Wholesale and VIP prices and cost prices live in `adeeb_variant_private`, readable by owner/accountant only.
  Traders get their own tier's price through `adeeb_wholesale_catalog()`; cashiers through `adeeb_pos_catalog()`.
- All money-moving steps are database functions (`adeeb_place_order`, `adeeb_place_wholesale_order`, `adeeb_pos_sale`,
  `adeeb_set_order_status`, `adeeb_receive_purchase`, ...), so stock and the trader ledger always stay in step.
- A wholesale order reserves stock when the trader sends it, and is posted to the trader's account when the owner confirms it.

## Running locally

```bash
cp .env.example .env.local   # URL + publishable key of the Supabase project
npm install
npm run dev
```

The first owner account is created directly in the database (see the project notes); after that the owner adds staff from `/admin/staff`.
