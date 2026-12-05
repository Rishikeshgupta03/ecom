# STEPX — Men's Shoes Store

A full-stack e-commerce store for men's footwear, built with Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS and MongoDB (Mongoose). Orders are cash on delivery.

## Features

**Storefront**
- Home page with featured collection, best sellers and a working newsletter signup
- Listing page with search, category / brand / size / colour / price filters, sorting and pagination
- Product page built like a real shoe store: size-wise stock with sold-out sizes, colour, size guide, pincode delivery check, specs (material, closure, occasion, SKU, weight), gallery, wishlist and reviews
- Cart and checkout with coupon codes, saved addresses, COD and a live order summary
- Order page with status timeline, courier + AWB tracking, downloadable PDF invoice and a 7-day return / size-exchange request
- Forgot-password and email-verification flows (SMTP optional in development)
- SEO: slug URLs, per-product metadata and OpenGraph images, Product JSON-LD, `sitemap.xml` and `robots.txt`
- Policy pages: shipping, returns & exchanges, privacy, terms and a men's size guide

**Admin panel** (`/admin`)
- Overview with live product/order/customer/revenue stats
- Products: create, edit and delete with brand, sizes & stock per size, colours, material, closure, occasion, SKU, weight, flags and direct image upload (JPG/PNG/WebP/GIF, max 5 MB)
- Orders: filter by status or return requests, see the exact size/colour to pack, add courier + AWB, move an order through pending → confirmed → shipped → delivered, cancel (per-size stock is released), download the invoice and approve / reject / complete returns — each change emails the customer
- Customers: list with orders, spend and wishlist counts
- Analytics: revenue, last 6 months sales, status breakdown, top products, low stock alerts

## Getting started

```bash
npm install
cp .env.example .env   # then fill in the values
npm run seed           # demo products (per-size stock), coupons and accounts
npm run dev
```

The app runs on http://localhost:3000 by default.

### Environment variables

| Variable | Required | Description |
| --- | --- | --- |
| `MONGODB_URI` | Yes | MongoDB connection string (local or Atlas) |
| `JWT_SECRET` | Yes in production | Secret used to sign login tokens (min. 32 characters) |
| `NEXT_PUBLIC_APP_URL` | Yes in production | Public base URL used in email links, canonicals, sitemap and OG tags |
| `NEXT_PUBLIC_API_URL` | No | API base URL, defaults to `http://localhost:3000` |
| `SMTP_HOST` | No | SMTP server for password reset, verification and order emails |
| `SMTP_PORT` | No | SMTP port, defaults to `587` (use `465` for implicit TLS) |
| `SMTP_USER` | No | SMTP username |
| `SMTP_PASS` | No | SMTP password or app password |
| `EMAIL_FROM` | No | From address, defaults to `SMTP_USER` |
| `NEXT_PUBLIC_GSTIN` | No | GSTIN printed on invoice PDFs |

Without MongoDB the storefront shows an empty catalogue and the account/admin areas report errors. Run `npm run seed` against a real database before showing the site to anyone.

### Demo accounts (created by `npm run seed`)

| Role | Email | Password |
| --- | --- | --- |
| Admin | `admin@stepx.com` | `Admin@123` |
| Customer | `customer@stepx.com` | `Customer@123` |

Change or delete these before going live.

### Demo coupons

| Code | Benefit | Minimum order |
| --- | --- | --- |
| `STEPX10` | 10% off | ₹1000 |
| `FLAT200` | ₹200 off | ₹1999 |

## Scripts

```bash
npm run dev        # start the dev server
npm run build      # production build (includes type-check and lint)
npm start          # run the production build
npm run lint       # lint only
npm run seed       # seed products, coupons and demo accounts
npm run gen:secret # print a random JWT_SECRET (48 bytes)
```

## Stock model

Stock is tracked per size in `sizeStock: [{ size, stock }]`. The model keeps `sizes` and the total `stock` in sync automatically. Checkout validates the exact size and quantity, reserves it atomically, and cancel/return flows put the same size back.

## Order maths

Subtotal, discount, shipping and tax are calculated in `lib/utils/pricing.ts`. The API recomputes everything server-side from database prices, so a tampered client cannot change what is charged. Coupons are validated again inside the order API (`lib/utils/coupon.ts`).

## Structure

```
app/                  routes (storefront, dashboard, admin, API handlers)
components/           shared UI (navbar, footer, product detail, home sections)
lib/db/models/        Mongoose models
lib/auth/             JWT helpers, guards and email tokens
lib/email/            SMTP mailer and order email templates
lib/utils/            pricing, coupons, invoice PDF, rate limiting, validators
scripts/seed.js       demo data seeder
store/                Zustand stores (cart, auth, UI)
types/                shared TypeScript types
```

## Email

Reset and verification tokens are random 32-byte values stored as SHA-256 hashes with an expiry (30 minutes for resets, 24 hours for verification).

Without `SMTP_HOST`/`SMTP_USER`/`SMTP_PASS` the app still works: emails are skipped, the reset/verification link is written to the server console and (outside production) returned to the page for testing. Order confirmation and status emails are simply skipped until SMTP is configured.

## Before going live

1. Set `MONGODB_URI` to a MongoDB Atlas cluster and run `npm run seed` (or start with an empty catalogue and add products from `/admin/products`).
2. Run `npm run gen:secret` and set the output as `JWT_SECRET` (32+ characters).
3. Configure `SMTP_*` and `EMAIL_FROM` so order, reset and verification emails are delivered.
4. Set `NEXT_PUBLIC_APP_URL` to the real domain (used in emails, canonicals and the sitemap).
5. Change the seeded demo passwords, or do not seed accounts in production.
6. Uploaded images are written to `public/uploads`. Serverless hosts (Vercel) do not keep that folder — use a VPS with a persistent disk, or move uploads to Cloudinary/S3 before launch.
7. Payment is cash on delivery only. An online gateway needs the client's merchant account and keys.

## Notes

- Authentication endpoints are rate limited in memory (per server instance). For multi-instance deployments, move the store in `lib/utils/rateLimit.ts` to Redis/Upstash.
- The return window is 7 days from delivery, enforced in `app/api/orders/[id]/route.ts`.
- The pincode delivery estimate is rule-based (`app/api/shipping/check/route.ts`). Plug in the courier's serviceability API when the shipping account is ready.

## Setup errors you may hit

**`E11000 duplicate key ... users index: phoneNumber_1 dup key { phoneNumber: null }`**
The connection string points at a database that an older build created. Run `npm run db:doctor` once (it drops leftover indexes and unusable user records), then run `npm run seed` again.
If `MONGODB_URI` has no database name, MongoDB silently uses `test`; add `/stepx` to the URI so the app gets its own clean database.

**`Illegal arguments: string, undefined` on login, or `password: Path password is required` on forgot-password**
Same cause: user documents left behind by the old schema without a password. `npm run db:doctor` removes them and `npm run seed` recreates the demo accounts.

**`Cannot call ... before initial connection is complete`**
Fixed in `lib/db/connection.ts`: the connection attempt is cached and awaited, so parallel requests cannot query before the driver is ready. If it appears again, make sure only one `MONGODB_URI` is set and restart `npm run dev`.
