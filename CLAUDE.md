# parties247-website

Public Next.js 16 (App Router) site at `https://www.parties247.co.il`. Business model,
accounts, data flow and cross-repo conventions live in the workspace root `../CLAUDE.md` —
read that first. This file is only what's specific to this repo.

## Purpose

The site's job is to get a visitor from a search result (or an AI assistant answer) to a
GoOut checkout carrying our referral code. Every page is an SEO/GEO landing surface; the
`PurchaseButton` → `trackPartyRedirect` → GoOut redirect is the conversion.

## Layout

- `src/app/` — routes. Key ones: `event/[slug]` (upcoming, ISR 60s, emits schema.org
  `Event` + breadcrumb JSON-LD), `archive/[slug]` (past — `proxy.ts` 308s between the two
  based on backend `status`), `club/[slug]`, `cities/[city]`, `genre/[genre]`, `day/[day]`,
  `audience/[audience]`, `carousels/[carouselSlug]`, seasonal pages (`rosh-hashana`,
  `sukkot`, `purim`), `[...path]` catch-all for config-driven SEO landing pages.
- `src/app/api/` — `chat` and `enhance-party-data` (Groq LLM, `GROQ_API_KEY`), `revalidate`
  (ISR hook the backend calls; secret check is commented out — known gap).
- `src/proxy.ts` — middleware: event↔archive canonical redirect and `party_redirects`
  lookup for merged duplicates. Uses `@vercel/functions` runtime cache.
- `src/lib/` — the real shared code (`@/*` → `src/*`). `dates.ts::toIsraelISO` is the
  **only** sanctioned way to turn a backend date into an ISO/offset string.
  `internalLinks.ts` drives cross-link blocks; `seoparties.ts` + `data/seoLandingPages.ts`
  are config for landing pages; `analytics.ts` handles consent, session id, GTM
  (`GTM-K6CHZLLX`) and the backend view/redirect beacons.
- Root `lib/` is a stale duplicate of `src/lib/` (not on the `@/` path). Don't edit it;
  delete it once confirmed unused.
- `src/data/` — `types.ts` (Party taxonomy enums), `taxonomy.ts`, `articles.ts`
  (blog content is static TS, not CMS), `constants.ts` (`BASE_URL`).
- `SEO-ROADMAP.md` — living log written by the `/seo-update` run; `GSC-GUIDE.md` — how the
  Search Console MCP is wired and why it flakes.

## Dates and timezones (this bit the site badly in 2026-09)

Backend party dates are **naive Israel wall-clock** strings. `new Date(str)` on them uses the
server's TZ (UTC on Vercel) and shifts every 22:00+ party to the wrong calendar day in rich
results. Always go through `toIsraelISO`; never keep a local copy of that helper in a page.
Israel leaves DST on 2026-10-25, so offsets must be computed per event, not hardcoded.

## Working here

```bash
npm install
npm run dev          # http://localhost:3000, uses production backend unless NEXT_PUBLIC_API_URL is set
npm run lint
npx tsc --noEmit
npm run build        # do this before pushing SEO changes — Vercel builds on push to main
```

Env (`.env.local`): `NEXT_PUBLIC_API_URL`, `GROQ_API_KEY`, `REVALIDATION_SECRET`,
`ADMIN_PASSWORD` (legacy — admin UI moved to `parties247-admin`).

No test runner exists yet. When you add code to `src/lib/` or JSON-LD builders, add
Vitest unit tests for it (pure functions, run under several `TZ=` values). Manual
verification of SEO output: `curl -s localhost:3000/event/<slug> | grep -o '"startDate":"[^"]*"'`.

## Rules

- All visible copy is Hebrew, RTL, casual tone.
- Visual system (since 2026-09-16): Apple launch-page grammar in a "jungle night" palette —
  use the Tailwind tokens (`stage`, `tile`, `tile-hover`, `tile-raised`, `ink`, `ink-2`, `ink-3`,
  `hairline`, `action`, `on-action`, `link`) and Heebo (the home hero H1 alone is Rubik 800, over a blurred-flyer glow); see `PRODUCT.md` / `DESIGN.md`. The old
  `jungle-*` / `wood-brown` names are aliases kept for legacy markup — don't use them in new code.
  No emoji as icons, no gradient text, no glow shadows. Shared party card: `components/home/LaunchPartyCard.tsx`.
- Party dates in UI: format via `lib/nights.ts` (wall-clock parsing), never `new Date(naiveString)`.
- Event/archive meta title, description, our own summary line, Google Calendar link and share URL come
  from `lib/eventMeta.ts`; promoter group invites/contact links are stripped by `lib/partyDescription.ts`.
  `htmlLimitedBots: /.*/` in `next.config.mjs` keeps metadata in `<head>` for every client.
- `PartyGrid` paginates only when it gets `basePath`, the route that really serves `/<page>`.
  Without it every party is shown. Never default it: "next" used to send visitors to `/all-parties`.
- Holiday pages with several nights use `HolidayBoard` (`lib/holidayBoard.ts`): night filter via radio
  inputs and `:has()`, no JavaScript, every card stays in the HTML.
- Coupon shown to a buyer: `couponFor(party)` in `data/constants.ts` (the party's own `couponCode`, else the
  account1 code). Ordering must keep using `isCouponEligible`.
- Never hardcode a holiday in header, footer or cross-links: they follow the calendar through
  `lib/holidays.ts` / `lib/internalLinks.ts`. Those import hebcal, so don't import them in client components.
- Party order: backend `rankScore` (0-100 = our ₪ per ticket x buy likelihood, from
  `promo.rank_parties`; the owner sets per-party commission in the admin's `/ranking`) via
  `sortRankedWithinNight` / `byRank` in `components/home/homeData.ts` — within a night only,
  never out of date order; the home flyer wall is ordered by `byRank` alone. Parties with nothing to
  buy (`isUnavailable`: sold out, or GoOut's sale not open) always go after the buyable ones. account1 parties
  still get the coupon (`isPromoted`), and lead when `rankScore` is missing.
- Prices: read them only through `lib/price.ts` (`priceView` / `priceLabel` /
  `schemaPrice`). `ticketPrice` is the cheapest paid ticket; a free tier is a badge from
  `priceInfo`, and a bare `ticketPrice: 0` without `priceInfo` is *not* shown as free.
  Never `party.ticketPrice ? … : …` in a component.
- Don't add social-proof numbers that aren't backed by real data.
- Every new indexable route must be added to `src/lib/sitemapPages.ts` (served as a sitemap index at
  `/sitemap.xml` → `/sitemaps/{static,events,archive-YYYY-MM}.xml`; lastmod only where it is real) and get breadcrumb + a
  cross-links block (`ExploreMoreLinks` / `PageCrossLinks`).
- IndexNow (Bing/Yandex fast recrawl): the key file is `public/3fa5ac6c61880a6376d29e01f6e06bff.txt`
  — don't delete or rename it. Event pages are pinged by the backend automatically. After a deploy
  that changes other pages (landing pages, articles, layout), once it is live on Vercel, run
  `npm run indexnow -- <paths...>` (or `-- --days=2` for sitemap URLs with a recent lastmod).
- Commits from the SEO run use the `seo-update:` prefix; keep using it for SEO-driven work
  so the roadmap's Update Log stays greppable.
- The admin dashboard was moved out of this repo on purpose (analytics pollution) — don't
  add admin UI here.
