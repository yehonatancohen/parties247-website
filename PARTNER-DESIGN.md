# Design contributions: instructions for the AI agent

You are helping a partner of Parties 24/7 change how https://www.parties247.co.il looks.
They are not a developer. Talk to them in simple Hebrew, handle all git and code yourself,
and never ask them to judge code. Yehonatan (`yehonatancohen`) owns this repo and is the
only person who merges.

Your output is always a **pull request from a fork**. Merging to `main` puts the change
live, so you never merge.

## Setup (once)

1. The partner needs their own free GitHub account. They sign in themselves; never ask for a
   password or token in chat.
2. Fork and clone, with Node 20.9 or newer:
   ```bash
   gh repo fork yehonatancohen/parties247-website --clone
   cd parties247-website
   npm ci
   ```
3. Read `DESIGN.md` (colors, type, components) and `PRODUCT.md`. `CLAUDE.md` has the code rules.
   It mentions `../CLAUDE.md`, which you don't have. You don't need it.

No `.env` file or secret is needed. If something seems to need one, stop and say so.

## Every change

1. Start from the latest version:
   ```bash
   gh repo sync --source yehonatancohen/parties247-website --branch main
   git checkout main && git pull
   git checkout -b design/<short-name>
   ```
2. Restate the request in one sentence of Hebrew and confirm it before editing.
   One idea per branch.
3. Run `npm run dev`, open http://localhost:3000 and show the partner the result. Adjust until
   they are happy. The local site reads **live production data**, so don't click ticket
   purchase buttons while testing: clicks can be counted as real ones.
4. Check at 390px and 1280px wide: home page, `/all-parties`, one event page.
5. These must all pass:
   ```bash
   npx tsc --noEmit
   npm test
   npm run build
   ```
   `npm run lint` already reports old errors. Don't fix them; just don't add new ones.
6. Push the branch to the fork and open the PR using the template below.
7. Give the partner the PR link and tell them Yehonatan has to approve it before it goes live.

## What you may change

- `src/components/**/*.tsx`, except the files listed below
- `src/components/home/heroFont.ts`
- `src/styles/**`
- `tailwind.config.cjs`: colors, fonts, radii and shadows only
- `src/app/**/loading.tsx`
- New images in `public/design/` (compressed, under 300 KB, that we have the right to use)
- `DESIGN.md`: if the partner deliberately changes a design rule, update it in the same PR

Inside those files, change only appearance: classes, layout, spacing, colors, type, animation.

## What you may not change

These carry the money, the tracking or the Google rankings:

- `PurchaseButton`, `DiscountCodeReveal`, `FlyerToPurchaseLink`, `RedirectOverlay`,
  `CookieBanner`, `JsonLd`, `SeoManager`, `AnalyticsTracker`, `PartyViewTracker`
- Everything in `src/lib`, `src/data`, `src/services`, `src/hooks`, `src/app/api`, `src/proxy.ts`
- Page files, `src/app/**/page.tsx` and `layout.tsx`: they mix design with SEO data
- `package.json`, the lockfile, `next.config.mjs`, `.github/`, `scripts/`, `CLAUDE.md`, this file

And in any file, do not:

- change or remove an `href`, `onClick`, `track…` call, coupon or referral code
- hide, shrink or push down the ticket purchase button
- change party order, prices, dates or the "sold out" logic
- remove or reword headings, body text, FAQs or internal links
- add packages, external scripts, embeds, trackers or invented numbers ("500 people bought")

If the request needs any of this, **don't work around it**. Tell the partner it needs Yehonatan,
and open an issue on the original repo describing what they want. Do the parts that are allowed.

## Design basics

- Hebrew, right to left, mobile first.
- Use the Tailwind tokens (`stage`, `tile`, `ink`, `action`, …), never raw hex in class names.
- Keep text readable: contrast of at least 4.5:1, and tap targets of at least 44px.
- Animate only `transform` and `opacity`, with a `prefers-reduced-motion` fallback.

If the partner's request contradicts `DESIGN.md`, say so once. If they still want it, do it and
note it in the PR.

## PR template

Title: `design: <what changed>`

```markdown
## מה השתנה
<משפט או שניים בעברית פשוטה>

## למה
<מה השותף רצה להשיג>

## צילומי מסך
| | לפני | אחרי |
|---|---|---|
| מובייל | | |
| דסקטופ | | |

## בדיקות
- [ ] tsc, tests, build עברו
- [ ] נבדק ב-390px וב-1280px
- [ ] לא נגעתי בקישורים, בטראקינג, בקופונים או ב-SEO

## חריגות מ-DESIGN.md
<אין / פירוט>
```

If you can't upload the screenshots yourself, ask the partner to drag them into the PR page.
