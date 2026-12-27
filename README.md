# Pinterstey (repo: Pintersty)

Kawaii gifts, stationery and accessories web shop for India. **React 18 + Vite** storefront and admin panel, a **single Node API handler** (`server/handler.js`) on **Vercel serverless**, **Turso (libSQL/SQLite)** database, **Razorpay** online payments, optional **Cloudflare R2** for images, optional **Google sign-in**.

> **For AI agents: read this file first, then open only the files you need.** Section 1 is the cheat sheet. The rest is a map of every feature and where it lives, so you do not have to explore the repo. Keep this file up to date when you change behaviour (see section 14).

---

## 1. Cheat sheet (read this even if you read nothing else)

| Topic | Fact |
|---|---|
| Run locally | `npm install && npm run dev` -> http://localhost:3000 (Vite moves to 3001, 3002... if the port is busy). The Vite dev server also serves `/api` by running the same handler as production (see `vite.config.js`). |
| **Database danger** | If `.env` has `TURSO_DATABASE_URL` + `TURSO_AUTH_TOKEN`, local dev talks to the **LIVE database** (real orders and customers). Without them it uses a throw-away **in-memory** DB (seeded automatically, resets on restart). Tests always use in-memory. |
| Test | `npm test` (Node's built-in runner; 4 files in `tests/`; they start the real handler on a private in-memory DB). Run it after every server change. |
| Build | `npm run build` -> `dist/`. |
| Deploy | Push to `main` -> Vercel auto-deploys (assumed). `vercel.json` pins functions to region **`bom1`** (Mumbai, next to Turso `ap-south-1`) - keep API and DB in the same region or every query gets ~250 ms slower. |
| Secrets | `.env` is git-ignored. **Never commit it, never print tokens, never paste them into code.** Check `git ls-files \| grep "^\.env"` is empty before pushing. |
| API shape | One file, `server/handler.js` (~1200 lines). Routes are `if (m === 'GET' && key === 'x/y')` blocks inside `route()`. Search for the route key (e.g. `'payments/verify'`). |
| Shared validation | `src/data/validate.js` is used by BOTH browser and server (pure functions). Server is the source of truth. |
| Money | Prices are plain rupees (REAL). Razorpay amounts are converted to paise in `server/razorpay.js`. |
| IDs | Orders: `PT` + 9 random digits (`crypto.randomInt`). Customers/admins/products/reviews: numeric (`Date.now()`-style via `nextId()`), products also have a unique `handle` (URL slug). |
| Phones | `body{zoom:.92}` in `src/css/base.css` scales the whole page on phones (<=767px). Anything mounted on `<body>` outside React's tree (Razorpay window, portals) inherits it - see the counter-zoom in `src/css/cart.css`. |
| CSP | `vercel.json` sets a strict Content-Security-Policy. `script-src` has **no `'unsafe-inline'`**: the one inline script in `index.html` is allowed by its **sha256 hash**, and the font `onload` attribute by an `unsafe-hashes` hash. **If you edit that inline script or the `onload`, recompute the hash and update `vercel.json`, or the page breaks.** |
| Git | Commit message ends with the `Co-Authored-By` line given by the harness. The owner asks for pushes explicitly ("push it to main"). Don't push without being asked. |

---

## 2. Tech stack and layout

```
api/index.js              Vercel entry: re-exports server/handler.js
server/
  handler.js              ALL API routes, auth, rate limits, orders, payments, admin
  db.js                   Turso client, SCHEMA + MIGRATIONS, row mappers (mapProduct, mapOrder ...), scrypt password helpers, PERMS
  security.js             okImage/okLink validators, weakPassword, login throttles (memory + DB), clientIp, sharedLimit/softLimit rate limiters
  razorpay.js             Razorpay REST calls + signature checks (payment + webhook)
  coupons.js              coupon rules (public check, order placement, admin list share it)
  r2.js                   Cloudflare R2 (SigV4, no SDK): upload images, presigned video PUT
  googleToken.js          verifies Google ID tokens locally with cached Google public keys
  seo.js                  server-rendered meta tags for crawlers, sitemap.xml, robots.txt
src/
  main.jsx, App.jsx       bootstrap, router, lazy pages, route progress bar, catalog prefetch, Google warm-up
  api.js                  fetch wrapper (timeouts, retries on 429/5xx, bearer tokens)
  context/Store.jsx       customer-side global state (cart, wishlist, orders, user, auth modal, toast, placeOrder/confirmOnline/abandonOnline)
  featureFlags.js         NOTIFICATIONS flag (currently false)
  pages/                  Home Collection Product Search Cart Checkout; Account.jsx (also exports Login, OrderDetail, Wishlist); Static.jsx (About, Contact, FAQ, Policy, Blog, BlogPost, NotFound)
  components/             Header Footer Banners(Hero) Sections(TrustStrip, categories, products, reviews...) ProductCard CartDrawer AuthModal AuthForm GoogleButton EmailPopup WhatsApp GiftOffer WatchShop RecentShowcase Slider Logo(seasonal decorations) Theme Skeleton(LazyImage) ...
  data/                   products.js (catalog hydration + settings), seed.js (default data), validate.js, season.js, seoShared.js, images.js, video.js, safeUrl.js, addresses.js, freeGifts.js, orderAlerts.js, posts.js, reviews.js
  admin/                  AdminApp.jsx (shell, nav, routes), adminStore.jsx (admin state + API calls), ui.jsx (Table, Modal, Switch, ...), imgutil.js (image compressor), pages/*
  css/                    base, layout, home, shop, cards, cart (cart+checkout+auth bits), account, static, loader  (admin styles: src/admin/admin.css)
scripts/                  create-admin, seed-demo, migrate-images-to-r2, loadtest, peak-test, bench-server, turso-server
tests/                    api.test.mjs (main), r2, razorpay, season, helpers.mjs
vercel.json               region bom1, rewrites (SEO for crawlers by user-agent), security headers, CSP, cache headers
```

---

## 3. Environment variables

| Variable | Purpose |
|---|---|
| `TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN` | Database. Missing/placeholder -> in-memory DB (data lost on restart). If a Turso URL is set but the connection fails at startup, `ensure()` falls back to in-memory with a warning. |
| `SESSION_SECRET` | Signs login tokens. **Set a separate random value in production.** If missing, it falls back to `TURSO_AUTH_TOKEN` (and logs a warning in production). In production without either, the server throws. |
| `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET` | Turn on online payment (use `rzp_test_...` while testing). Without them online payment is off everywhere. |
| `RAZORPAY_WEBHOOK_SECRET` | Optional; verifies `payment.captured` webhooks at `POST /api/payments/webhook` so paid orders confirm even if the customer closes the tab. |
| `GOOGLE_CLIENT_ID` | Enables "Continue with Google". The live site address must be an authorised JavaScript origin in Google Cloud. |
| `ADMIN_SETUP_TOKEN` | In production (`VERCEL`/`NODE_ENV=production`) first-admin setup via the web is locked unless this matches `body.setupToken`. Normal way: `npm run create-admin`. |
| `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET`, `R2_PUBLIC_URL` | Cloudflare R2 image storage (all five or it stays off; photos then live in the DB as base64). |
| `SITE_URL` | Canonical site address for sitemap/SEO (otherwise the visitor's host). |
| `MAX_INFLIGHT`, `REQ_TIMEOUT_MS`, `TRUST_XFF` | Load-shedding limit (default 600), per-request timeout (default 25 s), trust `X-Forwarded-For` only behind your own proxy. |

---

## 4. Database (Turso / SQLite)

Created and migrated by `ensure()` in `server/db.js` on the first request of each server instance. A `schema_v` row in `settings` (value = `v<SCHEMA.length>.<MIGRATIONS.length>`) lets warm starts skip all DDL with one tiny read. **To change the schema: append a statement to `SCHEMA` or `MIGRATIONS`** (never edit old ones); the version changes and the migration runs once.

Tables: `products`, `categories`, `orders`, `reviews`, `posts` (blog), `customers`, `addresses`, `admins`, `coupons`, `free_gifts`, `transactions`, `refunds`, `subscribers`, `rate_limits`, `settings` (key/value).

Good to know:
- `settings` rows: `site` (JSON: store name, contacts, social links, `freeShip` (default 1999), `shipFee` (60), `codEnabled`, `announcementOn`, `newsletterOn`, `watchShopOn`, `deliveryDays`, `promoText`, `defaultTheme`, `maintenance`, `banners[]`, `promos[]`, `seasons`, `seasonDates`), `online_pay` (`'off'` = admin switched online payment off; anything else = on), `schema_v`, `coupons_seeded`, `posts_seeded`.
- `orders.customer` is a **JSON text** column: name, email, phone, address, city, pincode, `customerId`, `giftWrap` (true when gift wrap requested), `giftPicks` (free-gift choices; feature currently hidden). `items` and `tracking` are JSON too. Statuses: `Pending` (online, unpaid, stock held), `Processing`, `Packed`, `Shipped`, `Delivered`, `Cancelled`. `pay_status`: `cod` / `pending` / `paid` / `failed` / `refunded`. `idem_key` has a unique index (idempotent order placement).
- `customers.verified` = 1 once the email was proven by Google sign-in (see Security).
- Product photos are either base64 data URIs in the DB, or public R2 URLs. List queries never pull the heavy photos: SQL swaps them for tiny `__d:` markers and the API serves `/api/media/...` URLs.
- `products.restock` = optional `YYYY-MM-DD` date a sold-out item is expected back (validated on save).
- Product `colors` (array) and `options` (groups like Size/Material) are JSON; a cart line's variant is saved as text like `"Blush Pink, Size: M"` and re-validated against the product on order.
- Default seed data (categories, products, reviews, posts, settings, coupon `CUTE10` 10%) lives in `src/data/seed.js` and is inserted when the DB is empty.

---

## 5. API reference (all under `/api`, JSON)

**Public**
- `GET health`, `catalog` (categories+products+settings+gifts, edge-cached `s-maxage=5`), `products` (paged/search/filter/sort, validated params), `posts`, `free-gifts`, `payments/config` (`{online}`), `customer/google-config`, `robots`, `sitemap`, `media/p|c|b|s|g/...` (images from DB; only real raster images are served, hardened headers)
- `POST coupons/validate`, `subscribe`, `reviews` (guest review -> pending), `orders`, `orders/lookup`, `GET orders/track?id=`
- `POST payments/verify`, `payments/fail`, `payments/webhook` (signature-protected)

**Customer** (Bearer token from login)
- `POST customer/signup | login | google`; `GET customer/me | orders`; `PATCH customer/me`; `PUT customer/photo`; `GET/POST/PATCH/DELETE customer/addresses[/:id]`; `POST customer/reviews`

**Admin** (Bearer admin token; each route calls `need('<perm>')`)
- Auth: `GET admin/status`, `POST admin/setup | login`, `PATCH admin/profile`, `PUT admin/photo`, `POST admin/password`
- Data: `GET admin/data` (everything the panel needs), products/categories CRUD, `admin/video-upload` (presigned R2 PUT), `admin/media-check`, `admin/customers`, orders (list/update/delete/`admin/orders/import`), `admin/transactions` (+ `/:id/refund`), `PUT admin/payments/online` (online payment on/off switch), `admin/free-gifts`, `admin/coupons`, `admin/subscribers`, blog `posts`, `reviews`, `PUT admin/settings` (WHOLE settings incl. banners - heavy), `PUT admin/seasons` (only season switches/dates - light), `admin/admins` (super only)

**Permissions** (`PERMS` in `server/db.js`): `orders, products, categories, reviews, blog, subscribers, coupons, refunds, settings`. Roles: `super` and `developer` (developer = super + hidden/protected account) can do everything; `sub` admins only their permissions. Any non-GET admin request clears the public catalog cache (`memClear()`).

**Rate limits** (per IP, DB-shared via `sharedLimit`): orders 8/10 min, order track 20, lookup 30, reviews 5/h, subscribe 6/h, coupon 40, payments 80, signup 8/h, customer login 30/15 min, admin login/setup 30/15 min, other customer calls 120, admin writes 300. Plus per-account login lockout (8 failures / 15 min, stored in DB under `lf:<email>`) and an in-memory guard. Load-shedding: >600 in-flight non-cheap requests get 503; `orders` and cached hot paths are never shed.

---

## 6. Storefront features (what exists and where)

- **Home** (`pages/Home.jsx`): hero banner slider (`components/Banners.jsx`; only the visible banner loads first, the rest ~3 s later), category circles, product sections (new/featured/fresh/best sellers, `Slider`), two promo banners, **Trust strip** (`Sections.jsx` `TrustStrip`: Prepaid/COD, Gift Ready, Secure, Friendly Support; 4 across on desktop, 2x2 on tablet and phone - keep phone layout as is), reviews, Watch & Shop video strip, recent best-seller showcase (mobile).
- **Catalog**: collection pages with category/sub-category/filter/sort/paging; **search** with live suggestions (`Header.jsx`) and `/search`.
- **Product page** (`pages/Product.jsx`): photo gallery + optional video (`data/video.js`: YouTube/Vimeo/Instagram/mp4), colour and option groups, quantity, Add to cart / Buy it now, wishlist heart, share menu, shipping/details accordions, reviews (verified-purchase reviews from the account page; guest reviews are moderated), related products.
- **Live stock hints**: `LOW_STOCK = 5` in `src/data/products.js`. Cards show an amber "Only N left" chip (1..5 units) or, when sold out with a future `restock` date, "Back 12 Jan"; the product page shows "Only N left, order soon" / "Sold out · back in stock on 12 Jan". Helpers: `lowStock()`, `restockText()`. CSS in `cards.css` / `shop.css`.
- **Cart**: drawer (`CartDrawer.jsx`) + `/cart` page; guest cart in localStorage; login is required at checkout (`goCheckout` opens `AuthModal`). Free-shipping threshold and shipping fee come from admin settings.
- **Checkout** (`pages/Checkout.jsx`): saved addresses (per customer) or new address, instant field validation (shared `validate.js`), coupon apply with animations, **Gift wrapping** (Yes/No, free; saved as `customer.giftWrap`), payment choice **Cash on delivery** or **Pay online** (only if Razorpay is configured and the admin switch is on), idempotency key per attempt (double click can't create two orders).
- **Cart stock caps**: `Store.jsx` clamps `addToCart`/`setQty` to the product's stock (`room(id)` = stock minus what is already in the cart across colours); the + buttons in `CartDrawer`, `Cart` and `Product` disable at the limit and show a "Max available (N)" / "Only N in stock · you can add M more" note. After the catalog refreshes (`catalogVersion` prop on `StoreProvider`) the cart is auto-trimmed to stock and sold-out lines are removed, with a toast. The server still re-checks stock at order time.
- **Order e-mails**: `server/mail.js` (nodemailer over SMTP) sends an order confirmation. COD orders: right after the order is created (`POST orders`). Online orders: once, inside `markPaid`, when the payment is first confirmed. Off unless `MAIL_USER` and `MAIL_PASS` are set (Gmail app password works); HTML template with product thumbnails (https photo URLs only), totals and a "View your order" link built from `SITE_URL` (default https://pintersty.vercel.app); optional `MAIL_HOST` (default smtp.gmail.com), `MAIL_PORT` (465), `MAIL_FROM`, `MAIL_REPLY_TO`. A mail failure never fails an order (logged only, 9 s cap). The "View your order" button opens `/account/orders/:id`: logged-in customers see the order, guests get the login popup (plus a "Log in to see your order" panel) and land on the order right after logging in. Shipped/delivered e-mails are not built yet.
- **Online payment flow**: `placeOrder` (creates `Pending` order, holds stock, creates Razorpay order) -> Razorpay window -> `handler` fires -> **success screen shows immediately** while `confirmOnline` verifies the signature on the server in the background (`POST payments/verify`); on failure the screen is removed and an error is shown. Cancel/failed -> `payments/fail` releases stock + coupon. Unpaid orders auto-expire after 30 min (`expireStalePending`). A payment that arrives after expiry re-takes stock if available, otherwise is **auto-refunded** (`markPaid`). The Razorpay script is preloaded when checkout opens.
- **Account** (`pages/Account.jsx`, tabs via `?tab=`): overview, my orders (status timeline, tracking, review a delivered item, "Gift wrapped" note), wishlist, profile (name/phone/photo, plus the saved-addresses card). `NOTIFICATIONS` tab is behind the flag (off).
- **Auth** (`AuthModal`, `AuthForm`, `GoogleButton`): email+password (8+ chars incl. letters and numbers) and Google. The popup closes **only with the X button**; clicking outside makes the X shake. Google's script + client id are **warmed when the site loads** (`warmGoogle` in `GoogleButton.jsx`) so the popup has no delay.
- **Seasons / festivals**: `Logo.jsx` draws festival decorations (New Year, Republic Day, Vishu, Ramzan/Eid (Islamic calendar), Independence Day, Onam, Santa hat). `data/season.js` decides which one: a season set to **Always on** wins; otherwise the first one whose dates match (Ramzan is computed from the browser's Islamic calendar unless dates are typed). The Christmas and New Year **hero slides** are normal editable banners with fixed ids `xmas`/`newyear` (Christmas shows 1-31 Dec).
- **Other**: dark/light/default theme (`Theme.jsx`), footer newsletter signup (`Footer.jsx`, shown on the home page only, and not when `newsletterOn === false`) and an email popup (`EmailPopup.jsx`, remembered in `sessionStorage`/`localStorage` key `pt_popup`), WhatsApp floating button, announcement bar (`announcementOn`, `promoText`), maintenance mode (`maintenance`), blog (`/blog`, admin-managed), static pages (about, contact, FAQ, policies), SEO (see below), skeleton loaders, route progress bar.
- **SEO**: `seoShared.js` decides titles/descriptions/JSON-LD; browser keeps tags right while navigating; `server/seo.js` + `vercel.json` rewrites serve the same tags in the first HTML **to crawler user-agents** (Google, WhatsApp, Facebook...). `/sitemap.xml`, `/robots.txt` are generated.

**Features that exist in code but are switched OFF** (search for the marker before "fixing" them):
- **Free gifts** (spend 499/999/1499 -> 1/2/3 free gifts; picker at checkout, admin `FreeGifts` page): code is commented with `FREE GIFT OFF`; menu item and checkout picker are hidden. Server side (`free_gifts` table, gift picks in orders) still works.
- **Notifications** (admin bell + customer tab): `NOTIFICATIONS = false` in `src/featureFlags.js`.

---

## 7. Admin panel (`/admin`)

Shell and nav: `src/admin/AdminApp.jsx` (groups: Workspace, Catalog, Manage). State and every API call: `adminStore.jsx` (optimistic updates; on error it reloads from the server). Pages in `src/admin/pages/`:

| Page | What it does | Permission |
|---|---|---|
| Dashboard | overview numbers | - |
| Orders | list with filters (status, payment, **gift wrap**), detail modal, status change, tracking details, cancel with refund for paid online orders, import, **Gift wrap column** | `orders` |
| Customers | customer list | `orders` |
| Products / Categories | CRUD, multi-photo upload with compression, variants (colours/options), video link, flags (new/popular/gift/featured/fresh/bestseller), stock, "Back in stock on" date | `products` / `categories` |
| Reviews | approve/reject/delete | `reviews` |
| Blog | posts with image | `blog` |
| Transactions | Razorpay payments, refunds (full/partial), **"Accept online payments" switch** (always visible; note shown if keys are missing) | `orders` (+`refunds` to refund, `settings` to toggle) |
| Seasons | per-festival Auto / Always on / Off + editable dates; one Always-on at a time; saves instantly through the light `admin/seasons` endpoint | `settings` |
| Coupons | percent/fixed, min order, max discount, usage limit, expiry, active | `coupons` |
| Subscribers | newsletter emails | `subscribers` |
| Team access | create/edit/disable sub-admins and their permissions | super only |
| Site settings (`/admin/settings/:section`) | tabs: Store, Banners, Shipping & storefront (COD switch, free-shipping amount, fee, delivery days), Social links | `settings` |
| Profile | own name/phone/photo/password | - |
| Free gifts | hidden (feature off) | `products` |

**Image uploads** (`src/admin/imgutil.js` `compressImage`): resizes to a long edge (default 1200 px; categories 800; gifts 500), encodes WebP at quality 0.86 (JPEG fallback), steps quality down to a floor of 0.74 to fit a byte cap (~200 KB), never upscales, keeps a tiny original untouched, accepts JPG/PNG/WebP/AVIF/GIF/BMP/SVG/TIFF/HEIC. Banners use a similar routine in `Settings.jsx` (cap ~230 KB). With R2 configured, saved photos are offloaded to R2 (`server/r2.js`).

---

## 8. Security model (do not weaken without a reason)

- **Passwords**: scrypt with per-user salt; constant-time compare. Customers need 8+ chars with letters and numbers (`weakPassword`).
- **Tokens**: HMAC-signed `{id|cid, k, exp}`; `k` is a fingerprint of the password hash so changing a password kills old sessions. Admin tokens last 24 h, customer 14 days. Every admin/customer request re-reads the account from the DB (disabled accounts lose access at once). Tokens live in `localStorage` (`pt_admin_token`, `pt_customer_token`); no cookies, so no CSRF.
- **Google sign-in**: token verified locally (`googleToken.js`) with aud/iss/exp/email_verified checks. If an existing account has `verified != 1` (made with a password, email never proven), the **first Google login replaces its password** with a random one and sets `verified=1` (stops "pre-hijack" by someone who registered a victim's email).
- **Orders**: prices, discounts, shipping and stock are recomputed server-side; the order row is inserted only if every product still has stock in the SAME batch (no overselling); coupon usage limit is checked in the same write; idempotency key prevents duplicates.
- **Payments**: signature checked with constant-time compare; refunds reserve the amount first (no double refund); webhook signature required.
- **Public order lookup** returns items/total/status/tracking/`giftWrap`, never name/phone/address.
- **Input**: all SQL is parameterised (dynamic parts are fixed whitelists); `okImage`/`okLink` block `javascript:` links and non-raster images; media is served with `nosniff`, sandbox CSP and `inline` disposition; React escapes output and there is no `dangerouslySetInnerHTML`.
- **Headers** (`vercel.json`): HSTS, `X-Frame-Options: DENY`, `nosniff`, Referrer-Policy, Permissions-Policy, strict CSP (see cheat sheet). No CORS headers: API is same-origin only.
- **First admin**: `/api/admin/setup` only works while the `admins` table is empty, and in production only with `ADMIN_SETUP_TOKEN`. Use `npm run create-admin -- email password [name]` instead.
- Known, accepted: signup says "email already registered" (user enumeration), because hiding it needs email verification (not built).

---

## 9. Performance notes (already done - don't undo)

- API runs in **bom1**, same region as Turso.
- `ensure()` skips all DDL when `schema_v` matches; settings cached 20 s; public catalog serialized + gzipped once and served with `s-maxage`/ETag; `/api/products` page cache 8 s; media cached immutable.
- `index.html` starts `fetch('/api/catalog')` in an inline script before React loads (`window.__cat`).
- Hero: only banner #0 loads first; other slides' images start ~3 s later (they are stacked, so the browser would otherwise download all).
- Google sign-in script + config preloaded after `load`; `preconnect` to Google in `index.html`.
- Admin Seasons uses a light endpoint because `PUT admin/settings` re-sends megabytes of base64 banner photos.
- **Biggest remaining cost: images.** A home load is ~4 MB; product/category photos come from the R2 public `pub-*.r2.dev` URL which has no CDN and is throttled. Fix path: custom domain on Cloudflare (or a Cloudflare Worker with caching) as `R2_PUBLIC_URL`, and recompress already-stored images (a script for that does not exist yet).

---

## 10. Commands

```
npm run dev            # dev server (+ /api), uses .env
npm run build          # production build to dist/
npm run preview        # serve dist/ (no /api)
npm test               # unit/API tests (in-memory DB)
npm run create-admin -- you@example.com 'StrongPass123' "Name"   # create/reset super admin in Turso
node scripts/seed-demo.mjs [--remove]          # tagged demo data for load tests
node scripts/migrate-images-to-r2.mjs [--apply]  # move DB photos to R2 (dry run by default)
npm run loadtest | node scripts/peak-test.mjs    # load / peak purchase tests on a private in-memory server
node scripts/turso-server.mjs                    # local API on the REAL Turso DB (used by peak-test TARGET=turso)
```

---

## 11. Testing

`tests/api.test.mjs` is the main suite: catalog, validation, order placement/stock races/idempotency, coupons, customer auth + lockout, admin permissions, seasons endpoint, gift wrap, reviews, payments helpers. `razorpay.test.mjs` (signatures), `r2.test.mjs` (SigV4/upload), `season.test.mjs` (logo season rules). When you add an endpoint or rule, add a test next to the closest existing one (`tests/helpers.mjs` gives `startServer()` and `call()`).

---

## 12. Conventions and gotchas

- Match the surrounding style: plain JS/JSX (no TypeScript), long single-line handlers are normal here, CSS in the per-area files, one comment line explaining *why*.
- Server-side changes to behaviour -> update/extend tests -> `npm test` -> `npm run build`.
- Anything that must work for guests AND logged-in customers: orders accept a Bearer token optionally (`customer.customerId` is attached if valid).
- Seasonal hero slides (`xmas`, `newyear`) are special-cased in `Banners.jsx`, `season.js` and CSS (`.xmas`, `.newyear`); the phone hero height is trimmed for them in `home.css`.
- Phones: don't add `maximum-scale`; page zoom is the CSS `body{zoom:.92}`; inputs use 17.5px font to avoid iOS auto-zoom.
- Admin tables use `DataTable` from `src/admin/ui.jsx` (`columns`, `filters`, `searchText`); filters appear above the table and cards on mobile.
- Hidden/odd files tracked in git: `.aistudio/...` and `public/assets/aistudio/*.jpg` are leftovers from the AI Studio export; safe to ignore (or remove after checking nothing references them).
- Vite chunking: pages are lazy-loaded in `App.jsx`; `prefetchPages` warms them on idle.
- Do not run load tests against production (`scripts/loadtest.mjs` refuses without `CONFIRM_STAGING=yes`).

---

## 13. Ideas not built yet (for planning)

Order emails/WhatsApp status messages, A/B testing of banners/headlines, password reset ("forgot password"), courier integration (Shiprocket/Delhivery) and live tracking, GST invoice PDF, abandoned-cart and back-in-stock alerts, product recommendations/bundles, loyalty/referrals, photo reviews, PWA install, sales dashboard, scheduled DB backups, error monitoring, image recompression script, R2 CDN domain/Worker.

---

## 14. Keeping this file useful (instructions for AI agents)

1. After you change behaviour, an endpoint, an env var, a DB column, a feature flag or a convention, **update the matching section here in the same commit**.
2. Prefer adding a short line in the right section over adding a new section. Keep it factual and verified against the code.
3. Never put secrets, real customer data, or tokens in this file.
4. If you find this file wrong, fix it - the next agent relies on it to avoid re-reading the repo.
