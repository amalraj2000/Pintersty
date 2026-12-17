# Pintersty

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
