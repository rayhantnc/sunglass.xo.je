# Focus Optics BD — Luxury Eyewear E-Commerce Platform

Full-stack luxury eyewear storefront, prescription lens configurator, customer portal, and admin dashboard built with **React + TypeScript + Vite + Tailwind CSS + Framer Motion + Express.js + Prisma MySQL schema**.

## Quick Start (Local / Preview)
```bash
npm install
npm run dev
```
By default, when `DATABASE_URL` is not configured, the Express server runs a clearly labeled **Demo Mode** JSON repository (`data/focus-optics-demo.json`) so all catalog browsing, filters, prescription configuration, cart/checkout, customer auth, and admin CRUD operations work immediately in preview.

## Feature Matrix
- **Working Live**: Homepage sections & hero slider, EN/BN language toggle, predictive search, category mega menu, 52-brand directory & brand landing pages, URL-synced multi-facet collection filters, product detail gallery + variant swatches + zoom, 7-step prescription lens configurator with live BDT pricing, persistent cart & coupon validation, checkout & order creation (COD), order tracking, customer auth (`scrypt` hashed passwords + secure sessions), full Admin Console (overview, products, CSV bulk import, brands, inventory, orders, prescriptions, coupons, banners, reviews, blog, settings, audit logs), XML sitemap, `robots.txt`, JSON-LD structured data, `/health`.
- **Demo Mode Only (Connect MySQL in Production)**: Persistent storage currently writes to a local JSON store unless `DATABASE_URL` is provided for MySQL + Prisma (`prisma/schema.prisma`). Catalog items & reviews are clearly labeled demo records. Real patient prescriptions must NOT be uploaded in demo mode.
- **Requires External Credentials**: bKash, Nagad, SSLCommerz online payment gateways; Pathao & Sundarban live courier booking APIs; SMTP email verification/reset delivery; durable S3-compatible private prescription storage; GA4 / GTM / Meta Pixel / CAPI.

## Scripts
- `npm run dev` — Start development Express + Vite server on `PORT` (default `3000`)
- `npm run build` — Build Vite frontend (`dist/`) and bundle Express server (`server.js`)
- `npm start` — Run production Express server (`node server.js`)
- `npm run lint` — TypeScript type check (`tsc --noEmit`)
- `npm test` — Run automated API and pricing tests
- `npm run db:generate` / `db:migrate` / `db:seed` — Prisma MySQL commands

See [DEPLOYMENT.md](./DEPLOYMENT.md) for step-by-step Hostinger Node.js + GitHub deployment.
