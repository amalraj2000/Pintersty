# Pinterstey

Customer-facing storefront (React + Vite). No admin yet.

```
npm install
npm run dev
```

Cart, wishlist, login and orders are demo-only and stored in localStorage.

## Database (Turso) and admin

Catalog, orders, reviews, admins and site settings are stored in a Turso (libSQL) database through the `/api` routes (`server/`, served by `api/index.js` on Vercel and by the Vite dev server locally).

1. Copy `.env.example` to `.env` and fill in `TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN` and `SESSION_SECRET` (the only variables needed, also on Vercel).
2. `npm install && npm run dev`. Tables are created and seeded automatically on the first request.
3. Admin panel: `/admin`. Admin accounts live in the `admins` table in Turso. Create/reset the super admin with `npm run create-admin -- you@example.com 'a-strong-password'`; add sub-admins from the Admins page.
4. On Vercel add the same variables under Project > Settings > Environment Variables, then redeploy.

Never commit `.env` (it is git-ignored).

## Cloudflare R2 image storage (optional)

Off by default (photos stay in the database). To switch on, create an R2 bucket, make it public through a custom domain
(e.g. `img.yourdomain.com`), create an R2 API token with *Object Read & Write* for that bucket, and set these environment
variables in Vercel (and `.env` locally):

`R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET`, `R2_PUBLIC_URL`

New product/category photos are then uploaded to R2 automatically when saved. To move the existing ones:
`node scripts/migrate-images-to-r2.mjs` (dry run) then `node scripts/migrate-images-to-r2.mjs --apply`.
Turning R2 off later is safe: photos already on R2 keep working through their URLs.
