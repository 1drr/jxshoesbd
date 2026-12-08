# Project Overview

## What it is

J.XSHOES — a single-vendor footwear e-commerce storefront built as a client-presentation demo, styled after Bangladeshi market leaders (batabd.com, apex4u.com). Bangladesh market rules: prices in Tk, cash on delivery nationwide, free delivery in Dhaka over Tk 2,000, 7-day returns, EMI from Tk 5,000.

## Users

- **Shoppers** (mobile-first, Bangla/English, low-to-mid digital skill): browse categories, check prices, order with COD.
- **Store admin** (single operator): manage products, orders, customers, settings via `/admin`.

## Features (as shipped)

- Home: hero campaign carousel, shop-by-category tiles, gift-voucher promo, tabs carousel (Best Sellers / Featured / On Sale), live catalog sections.
- Shop: category listing (`/shop/[category]`), search, filters (brand, color, price, sale).
- Product detail, cart, wishlist, checkout, account, login/register.
- Admin dashboard: products CRUD + image upload (R2), orders, customers, 7-day stats chart, settings.
- API: Cloudflare Pages Functions (`functions/api/*`) with D1; auth via HttpOnly session cookies; CSRF guard on mutating admin routes; R2 image upload + `/api/img/[key]` delivery.

## Business rules observed in code

- Prices/discounts computed server-side from D1 (`data/products.js` is the static fallback catalog used when the API is unreachable, e.g. local dev).
- Sale filter: `?sale=1` shows products with a discount.
- Catalog provider (`lib/catalog.jsx`) merges live D1 products over the static catalog; `live: false` when falling back.

## Out of scope / not implemented

- Payments gateway (COD only), email/SMS notifications, i18n Bangla copy (UI is English).
