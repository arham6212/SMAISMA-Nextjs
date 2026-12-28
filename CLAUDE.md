@AGENTS.md

# SMAISMA — working notes for Claude

Side project. Keep it out of GoalSquare: nothing from here goes in that repo, and nothing from there comes here.

**Ponytail is on for this project** (full level): smallest complete change, reuse what exists, no new dependencies for a few lines. AGENTS.md says the same.

## Stack and commands

Next.js 16.5 (App Router, Turbopack), React 19, TypeScript strict, Tailwind 4 via PostCSS (styles are mostly hand-written in `app/globals.css`), GSAP 3.13 + ScrollTrigger, lucide-react, Fontsource fonts. The backend is Supabase, called with plain `fetch`; env vars are in `.env.example`. No `next.config`.

```sh
npm run dev        # http://localhost:3000
npm run typecheck  # tsc --noEmit
npm run build      # prerenders every customer page; must stay green
```

There are no tests. Verify in the browser at a 375px mobile viewport first; the app is mobile-first.

## Map

| Path | What it is |
| --- | --- |
| `app/[[...slug]]/page.tsx` | The only route. Validates the slug, issues redirects for retired paths, `generateStaticParams` prerenders every page. Static page titles live in `pages`. |
| `app/layout.tsx` | Fonts, metadata (Open Graph, `metadataBase` = `contact.site`), café JSON-LD (no hours: those are admin free text), launch-splash inline script (first visit / installed PWA only). |
| `app/sitemap.ts`, `app/robots.ts` | Sitemap from the page's `generateStaticParams` (minus redirecting reward paths). Robots blocks `/admin` and `/api/`, and the whole admin deployment. |
| `components/smaisma.tsx` | Client shell: header, language state (`localStorage["smaisma-language"]`), `dir`/`lang` on `<html>`, picks the screen from `slug[0]`. `prepare` and `finder` are "immersive" (no bottom nav). |
| `components/ui.tsx` | `Locale` context + `useLocale()` (`t(en, ar)`, `localize([en, ar])`), `Photo`, `ProductCard`, `Price` (QAR via Intl), `BottomNavigation`, `StampRow`. |
| `components/home.tsx` | Home: hero, category drawer, featured Spanish Latte, finder/dessert/rewards teasers. |
| `components/menu.tsx` | `Catalogue` (search + category), `ProductPage`. |
| `components/compare.tsx` | `Compare` (`?left=&right=`, updated with `history.replaceState`): drink pair, "What’s your taste?" picks a winner, taste bars, and an "Inside the cup" fold-out. Styles in `compare.css`, maths in `lib/compare.ts`; it never estimates calories, sugar grams or caffeine mg. |
| `components/compare-dialogs.tsx` | Shared by compare and finder: drink picker, "At the counter" card (sends no order), prices and servings. |
| `components/finder.tsx` | 3-question drink finder. The answers live in the URL (`?family=&style=&finish=&step=`), with the last result kept in `sessionStorage`. Result at `/finder/result`. Styles in `finder.css`. |
| `components/preparation.tsx` | Scroll-driven preparation viewer + hot/iced chooser. Lazy-loaded with `next/dynamic`. |
| `components/recipe-preview.tsx` | "Reference preparation" disclosure on product pages: CSS vessel with coloured layers + step player. |
| `components/services.tsx` | More/Story/Branches/Events/Wholesale pages, inquiry & feedback forms (sent to the admin inbox, or a copyable draft without Supabase), Rewards (live stamp card). |
| `smaisma-menu.json` | Source of truth for products, categories, prices, taste scores, verification flags. Schema in `lib/menu-schema.ts`. |
| `lib/catalogue.ts` | Turns the JSON into `products`/`categories`: Arabic category names, image mapping (`productImages`), which products get a preparation scene. `filtered-coffee` is exposed as id `v60`. |
| `lib/menu-copy.ts` | Arabic for ingredients, recipe steps, descriptions. |
| `lib/drink-discovery.ts` | Finder scoring (`recommendDrinks`) and the shared `tasteAttributes`. |
| `lib/preparation-scenes.ts` | Stage data for the GSAP scenes: `spanishLatte`, `hotV60`, `icedV60`. |
| `lib/preparation-motion.ts` | The GSAP timeline + ScrollTrigger engine. |

Routes: `/`, `/menu[/category]`, `/product/:id[?flavor=]`, `/prepare/:id[/hot|iced]`, `/compare`, `/finder[/result]`, `/rewards`, `/more`, `/story`, `/branches`, `/events[/inquiry]`, `/wholesale[/inquiry]`, `/feedback`, `/table?t=<table token>`.

All copy is bilingual as a `[english, arabic]` tuple. Any new string needs both.

## Theme

All colours, text sizes, headings, spacing and corners are tokens in `app/theme.css`; the rules are in `docs/theme.md`. Every new or changed style uses them. No raw `font-size`, `gap`, `border-radius` or `font-weight` values, except for illustrations.

## GSAP

GSAP is used in exactly two places, both loaded on demand (never on home/menu).

### 1. Preparation scroll scenes — `lib/preparation-motion.ts`

Used by `/prepare/spanish-latte` and `/prepare/v60/hot|iced`.

Flow in `components/preparation.tsx`:
1. Renders every stage as a stacked `.preparation-frame` (only `.current` visible) plus optional overlay rigs: `.preparation-pour`, `.preparation-bar-spoon`, `.preparation-kettle`, `.preparation-brew-drop`, `.preparation-lift`. Without JS/GSAP the up/down buttons just swap `.current`.
2. If `(prefers-reduced-motion: no-preference) and (min-height: 480px)` matches, it dynamically imports the motion module **and** waits for every frame image to `decode()`, then sets `data-scroll` on the section. CSS then makes the section `100svh + --preparation-distance` tall with a sticky view.
3. `startPreparationMotion(track, frames, stops, onStageChange)` builds one paused timeline inside `gsap.context` and binds it to a `ScrollTrigger` (`start: "top top"`, `end: "bottom bottom"`, `scrub: 0.5`).
4. Re-runs if the media query changes; `destroy()` → `context.revert()` on unmount.

Timeline model:
- **Stops**: stage *i* starts at the cumulative sum of `scrollWeight` (default 1). Scroll distance is `lastStop * 80svh`.
- Each transition into stage *i* starts at `start + 13%` of its segment and lasts 72% (stir stages: 24% / 53%).
- Stage flags in `preparation-scenes.ts` choose the effect, read back from `data-*` attributes on the frame:
  - `reveal: "rise" | "sink"` — the incoming frame's window slides in while its shot counter-translates, so the glass stays still and only the liquid line moves. Window is 125% of the shot (CSS).
  - `pour: "milk" | "espresso"` — the stream clip-path grows down, then drains; colour from `[data-liquid]` in CSS.
  - `kettle: "bloom" | "spiral"` — the kettle slides in, water clip grows; `spiral` adds an 11-point circular keyframe path.
  - `drain` — three falling drops.
  - `lift` — the previous frame's image is shown on `.preparation-lift` and lifted away (dripper removed).
  - `stir` — the bar spoon drops in, sweeps left/right, leaves.
  - none → plain crossfade.
  - `framing {x, y, scale}` — CSS vars for small crop alignment.
- The caption switches when the stage's motion **starts** (`captionStops`, via the timeline's `onUpdate`): at `actionStart` (4% into the segment) for pour, kettle and stir stages, otherwise when the frame starts changing. Keep it past the segment start, or `seek()` would land on the next caption.
- `seek(index)` scrolls the window to `stops[index]` mapped onto the trigger range; the buttons use it when motion is active.

To add a product scene: add a `ProductPreparation` to `preparation-scenes.ts`, attach it in `lib/catalogue.ts` (`preparation:` line), and put matched WebPs under `public/images/preparation/<product>/`. No new component code. MOTION-PLAN.md has the art direction and asset rules.

### 2. Recipe layer fill — `components/recipe-preview.tsx`

"Play steps" dynamically imports `gsap`, advances the step caption every 2s with `timeline.call`, and fills the `[data-recipe-layer]`s bottom-up in step with it. Layer *i* starts at step ⌊i·steps/layers⌋ and fills until the next layer's step, so equal counts pair one-to-one and a single layer fills across the whole run. Reduced motion skips it. Pressing prev/next cancels the run (`context.revert()`).

### Elsewhere: CSS only

The launch splash, hovers and the drawers are CSS transitions/keyframes. The global `prefers-reduced-motion: reduce` rule shortens all CSS animations. README §12 has the motion tokens (100/180/280/450/700–1000ms).

## Gotchas

- `public/` is in `.graphifyignore`, and `graphify-out/` is gitignored. The README sets Graphify up with `uv tool install graphifyy`.
- `next dev` rewrites the Next.js block in AGENTS.md; commit it rather than fighting it.
- Next warns that it ignored `~/package-lock.json` (outside the repo). That's harmless.
- `generated_images/` (21 MB) holds source contact sheets only; nothing in the app references it. Kept as source art (deleting it would not shrink the clone, since it's in history).
- Product data flags like `verification.requiresBaristaReview` drive the "Reference profile" / "Illustrated brew guide" labels. Don't present those recipes as confirmed.

## Brand assets and icons
- `public/brand/smaisma-logo.png` (182×74) is the only original logo; there's no designer vector. `scripts/trace-logo.py` traces it into `smaisma-logo.svg` (≈97% pixel match; "EST. 2011" specks dropped, Arabic tagline approximate). Swap in a real vector if one turns up.
- The cup mark is redrawn by hand as a vector (`CUP` path in `scripts/build-icons.mjs`). That script builds every icon: `app/favicon.ico`, `app/icon.svg`, `app/apple-icon.png`, `public/icon-{192,512}.png`, `public/icon-maskable-512.png`, and the exports in `public/brand/` and `public/brand/png/`. Re-run `node scripts/build-icons.mjs` after editing either source.
- The launch splash (in `app/layout.tsx`) shows the mark, name and tagline in both languages; CSS picks the one matching `<html lang>`, which the head script sets from the saved language before paint.

## Admin

One codebase, two Vercel projects from the same repo:
- **Customer site** (smaisma.vercel.app): staff can sign in at /admin. The authenticated publish endpoint requires a staff account and server-only deploy hook.
- **Optional separate admin site**: APP_FLAVOR=admin keeps the entire deployment out of search. Set VERCEL_DEPLOY_HOOK_URL (the customer project deploy hook) on any deployment from which staff publish.

Data flow: the imported Supabase menu_products is the authoritative catalogue after the seed migration, including full original product profiles in details, bilingual descriptions, prices and artwork references. smaisma-menu.json remains an offline fallback and historical seed. Admin edits (price, in stock, shown on menu, homepage carousel position, EN/AR name and description) go to Supabase menu_overrides, which stores the differences from the database base. `scripts/pull-menu-overrides.mjs` runs before `dev`, `build` and `typecheck` and writes `lib/menu-overrides.json` (gitignored; `{}` when Supabase env is missing). `lib/catalogue.ts` merges it, so every customer page stays static. **Publish changes** in the admin calls the deploy hook, and the customer site rebuilds in about two minutes. If Supabase fails during a configured build, the build fails rather than shipping printed prices over saved edits.

Setup: run `supabase/migrations/20261213000000_menu_overrides.sql`, create staff users in Supabase Auth, then `insert into public.admins (user_id) values ('<auth user id>');`. Env vars are in `.env.example`. The admin signs in with email and password through the Supabase REST APIs (no supabase-js); the access token lasts one hour and `renew` in `components/admin.tsx` refreshes it while the tab stays open.

## Inbox (event, wholesale and feedback messages)

With Supabase env set, `Inquiry` in `components/services.tsx` inserts into `public.messages` (`kind`, `language`, `fields` keyed by field id) and shows a thank-you. Without env, or when sending fails, it falls back to the copy-a-draft screen. A hidden `website` field catches simple bots. The admin's **Inbox** tab lists new messages and marks them handled. Run `supabase/migrations/20261213010000_messages.sql` after the menu migration. Visitors can only insert `kind`, `language` and `fields`; only admins can read messages or change `handled`. There is no rate limit, so a determined spammer could still fill the table.

## Featured drinks carousel

`featuredProducts` in `lib/catalogue.ts` drives the homepage carousel. Order comes from `menu_overrides.featured` (1 = first, 0 = removed), falling back to `defaultFeatured` (Spanish Latte, V60, Matcha, Strawberry Mojito). Drinks without a photo are skipped. Ties keep menu order. Run `supabase/migrations/20261213020000_featured.sql` after the menu migration.

## Added products and photos

Staff add products in the admin (**Add a product**). All original and newly added products are stored in Supabase menu_products. scripts/pull-menu-overrides.mjs writes lib/menu-products.json (gitignored), and lib/catalogue.ts reads the rows through toMenuProduct, preserving imported product details, menu ordering, and stable IDs without duplication. New products have no taste, allergen or caffeine claims and are not comparable until a verified details record is supplied.

Photos upload to the public Storage bucket `menu-photos`. The admin resizes them to at most 1600px JPEG first. `menu_overrides.photo_url` replaces any product's photo; `Photo` in `components/ui.tsx` accepts a full `https://` URL as well as an image name. Deleting an added product leaves its photo file in the bucket. Run `supabase/migrations/20261213030000_menu_products.sql` after the other migrations.

## Opening hours and specials banner

Staff edit these in the admin's **Hours & banner** tab. They live in the single row of Supabase `site_settings` (`id = 1`). `scripts/pull-menu-overrides.mjs` writes it to `lib/site-settings.json` (gitignored) and `lib/site-settings.ts` reads it. Empty hours fall back to `defaultHours`. The banner (`SpecialsBanner` in `components/visit.tsx`) shows on the home page and menu only when one language is filled; the other language falls back to it. The banner has no end date: staff clear it and publish. Run `supabase/migrations/20261213040000_site_settings.sql` after the other migrations.

## Rewards stamp card

Staff stamp cards in the admin's **Rewards** tab by the customer's phone (`normalizePhone` in `lib/contact.ts` adds 974 to 8-digit numbers). Cards live in Supabase `reward_cards`, every change in `reward_events` with the staff account. Only admins can read either table; changes go through the `reward_add` and `reward_new_token` functions, which check the caller is an admin.

Customers never look up a phone number. Staff send a link (`/rewards?card=<token>`) to the customer's WhatsApp; the rewards page saves the token on that device, removes it from the address bar, and reads the stamp count live through `reward_card(token)`. The page also shows that link as a QR code (`rewardCardLink` in `lib/contact.ts`), which staff scan in the staff app to open the card. Keep the link's format in step with `cardToken` in the app's `lib/stamps.dart`. **Make a new link** replaces the token if a link leaks. The link uses `contact.site`, so it points to the customer deployment even if staff use a separate admin domain. Without Supabase env the page shows the old "Coming soon" card. Run `supabase/migrations/20261213050000_reward_cards.sql` after the other migrations, then `20261222200000_fix_reward_redeem.sql`: without it, redeeming and removing stamps always fail.

The Rewards tab also shows the card link as a QR code (`qrcode.react`) for the customer to scan at the counter.

## Table ordering

Staff add named tables or a numbered range in the admin's **Tables** tab and print a QR code for each (`/menu?t=<token>`), alongside one café QR (`/menu?walkin=1`) for walk-ins that clears prior table selection. **New code** replaces a token if it is misused. Scanning a table QR opens the full `/menu` directly, calls `table_menu` to verify the code and pull live prices/stock, saves the table session (`smaisma-table-session-v1`, 6-hour expiry), prefills dine-in with the table name, and strips `?t=` from the URL. The public PNG, SVG and both A2 posters in `public/print` use the same café QR. If the production URL changes, regenerate all four and the previews. Staff can print a single card or all visible cards after filtering. Legacy `/table?t=<token>` links migrate any saved cart/note and forward to `/menu?t=<token>`.

Customers browse `/menu`, `/product/:id`, `/finder` and `/compare` with one shared cart (`smaisma-menu-order-v1`), can edit the table number (keeping `table_id` linked to the scanned QR and recording `scanned_table_name` so `/admin#orders` flags mismatches), optionally enter their name and barista note, send the order without an account and pay at the counter. Order ids are read from `smaisma-website-orders` (plus legacy `smaisma-table-orders`) and polled every 15 seconds via `my_orders`. The **Orders** tab (`components/orders-admin.tsx`) polls every 10 seconds from every admin tab (`useOpenOrders`), plays a sound for new orders, shows customer name, source (`QR` / `Counter`) and any `Edited from <table name>` flag, and moves orders new → preparing → served, or cancelled with a reason. The reason ids live in `cancelReasons` (`lib/orders.ts`), the check in `20261227090000_order_cancel_reasons.sql` and the staff app’s `lib/orders.dart`; change all three together. `my_orders` shows customers only the reasons that help them.

`20261226000000_staff_push_tokens.sql` stores staff phones for order notifications; it is live, but neither app uses it yet. `20261222210000_table_orders.sql` holds the base tables and functions; `20261226090000_website_orders.sql` adds non-QR website orders; `20261226180000_staff_log_order.sql` adds `staff_menu` and `log_order`, which the staff app uses for counter orders (its item choices must match `choiceGroups`); `20261226200000_limit_website_orders.sql` limits orders without a table QR code to 5 waiting and 15 an hour per internet connection (30 and 60 for everyone), using addresses kept about 2 hours in `order_sources`; `20261226133500_qr_menu_ordering.sql` adds `customer_name`, `fulfilment` and `scanned_table_name`, updates `place_order` and `my_orders`, and fixes `place_website_order` dropping `customer_name` when a dine-in table is set. `place_order` takes names, prices and stock from `menu_products` plus `menu_overrides`, never from the phone, so edits apply to ordering at once, before **Publish changes**. Ice cream sizes are priced from `details.options`, which the admin cannot edit. Limits: 10 new orders waiting and 30 per hour for each table. Priced extras (sauce, fruit) are not offered until the café confirms them. The legacy `/table` route stays noindex and left out of the sitemap.

## Admin daily tools

- **Mark sold out / Back in stock** and **Take off menu / Put back on menu** save at once and apply to table ordering immediately; the menu page changes after publishing. The product form does not touch `available` or `listed`.
- The number on **Publish changes** counts `activity_log` rows newer than the last logged publish.
- Forms get `data-dirty` while staff type. `mayDiscard()` (`commerce-admin.tsx`) asks before a tab, filter or sign-out would lose edits. Any new control that unmounts a form must call it.
- The open tab is in the address (`/admin#orders`).

## Reports and activity log

Both tabs are in `components/activity-admin.tsx`, with the `DateRange` picker that order History and the Inbox also use. Dates are Qatar calendar days, both ends included.

`20261223200000_activity_log_and_report.sql` must be applied before deploying this version. `activity_report(from, to)` returns orders, inquiries (received and handled), stamps, daily totals, top items and orders by hour; it runs as the caller, so RLS limits it to admins. `activity_log` is filled by triggers, so the staff app's changes are recorded too. Admins can only read it. It never stores QR tokens, full phone numbers or message text. A new staff-edited table needs its own `log_activity` trigger and a `subject` case. `/api/publish` calls `log_publish()`.

The all-months table calls `monthly_report()` (`20261222201000_monthly_report.sql`): inquiries by kind, stamps given, free coffees redeemed and table orders (without cancelled ones) per month in Qatar time. It runs as the caller, so RLS limits it to admins. In `reward_events`, a change of -1 is a corrected stamp and anything lower is a redemption. WhatsApp inquiries are not recorded.

### Retail, catering and wholesale catalogue

Apply supabase/migrations/20261218150612_commerce_catalogue.sql before deploying this version with Supabase configured. It creates a public catalogue of product information with staff-only writes. The build script writes lib/commerce-catalogue.json (gitignored; empty array without Supabase). Customer pages merge saved entries with existing origin guides and catering defaults.

- **Coffee beans**: edit each of the three existing origin guides' actual lot, farm, process, roast, tasting notes, bag weights and QAR prices, availability and packet photo. Blank prices are quote-only. Restoring defaults returns the origin to an educational guide.
- **Catering**: customise each package style, including availability, starting price, guest capacity, duration, inclusions, sample menu and photo. Disabled packages cannot be selected in the enquiry wizard.
- **Wholesale**: optional minimum order, lead time and supply terms. Staff still confirm pricing and actual stock through enquiries.
- Saved entries go live after **Publish changes**. Retail basket enquiries and WhatsApp conversations are not automatically recorded in the inbox; direct website catering and wholesale enquiries remain in the existing messages table.

### Initial catalogue import

The migration supabase/migrations/20261218151648_import_existing_catalogue.sql imports all 38 original menu products with their complete profiles, translations, artwork references and ordering; the menu dataset metadata and 12 categories; three educational origin guides; three catering packages; wholesale's empty configurable supply terms; and the existing default business hours. It never overwrites existing catalogue entries or creates fake customer orders, enquiries, rewards, or verified bean inventory. Seeded product rows contain details and are hidden rather than deleted in the admin. The existing menu_overrides table remains the staff edit layer. The menu and coffee-origin kinds in commerce_catalogue carry the metadata and educational guide content, distinct from actual coffee lots. Static imagery and animation code stay in the repository. The one-time seed is reproducible from the original source declarations with scripts/generate-catalogue-seed.mjs; do not rerun a historical migration against production to change content. Apply a new migration instead.
