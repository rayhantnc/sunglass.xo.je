# Focus Optics BD — Hostinger Node.js Deployment Guide

Deploy this full-stack monorepo directly to **Hostinger Node.js Web App Hosting** from GitHub with **MySQL**—no Docker, Firebase, Supabase, or Google Cloud required.

## 1. Prerequisites
- Node.js **22 LTS** selected in Hostinger hPanel.
- A **MySQL database** created in Hostinger hPanel (`Databases → MySQL Databases`).
- A GitHub repository containing this code (branch: `main`).

## 2. Environment Variables (Hostinger hPanel)
Set these environment variables inside **Node.js → Environment Variables** (never commit `.env` to GitHub):

| Variable | Description |
| :--- | :--- |
| `NODE_ENV` | `production` |
| `PORT` | Assigned automatically by Hostinger (defaults to `3000` locally) |
| `APP_URL` | `https://focusopticsbd.com` |
| `DATABASE_URL` | `mysql://USER:PASSWORD@HOST:3306/DATABASE_NAME` |
| `SESSION_SECRET` | Long random secret string (32+ bytes) |
| `ADMIN_INITIAL_EMAIL` | Optional initial administrator email for seeding |
| `ADMIN_INITIAL_PASSWORD` | Optional initial administrator password for seeding |
| `BKASH_APP_KEY`, `BKASH_APP_SECRET`, `BKASH_USERNAME`, `BKASH_PASSWORD` | Optional bKash merchant credentials |
| `NAGAD_MERCHANT_ID`, `NAGAD_PUBLIC_KEY`, `NAGAD_PRIVATE_KEY` | Optional Nagad merchant credentials |
| `SSLCOMMERZ_STORE_ID`, `SSLCOMMERZ_STORE_PASS` | Optional SSLCommerz credentials |
| `PATHAO_CLIENT_ID`, `PATHAO_CLIENT_SECRET`, `PATHAO_USERNAME`, `PATHAO_PASSWORD` | Optional Pathao Courier API credentials |
| `SUNDARBAN_API_KEY` | Optional Sundarban Courier credentials |

## 3. Connect GitHub & Build on Hostinger
1. In Hostinger hPanel, open **Websites → Manage → Advanced → Node.js**.
2. Connect your GitHub repository and select branch `main`.
3. Set:
   - **Node version**: `22.x`
   - **Install command**: `npm ci`
   - **Build command**: `npm run build`
   - **Start command**: `npm start`
   - **Entry file**: `server.js`

## 4. Database Setup (Prisma + MySQL)
After setting `DATABASE_URL`, run via Hostinger SSH terminal:
```bash
npm install prisma @prisma/client
npm run db:generate
npm run db:migrate
npm run db:seed
```
Then confirm health at: `https://focusopticsbd.com/health`

## 5. Persistent File Storage
- Do **not** store production product images or private customer prescriptions inside `dist/` or ephemeral build folders.
- Configure external durable storage (e.g., S3-compatible object storage with signed private URLs for prescriptions) and keep strict access checks before serving files.

## 6. Database Backups & Rollback
- Enable automated daily MySQL backups inside Hostinger hPanel (`Databases → Backups`).
- Before major releases, export a snapshot via `mysqldump`.
- To roll back a deployment, re-deploy the previous tagged Git commit from GitHub in hPanel.
