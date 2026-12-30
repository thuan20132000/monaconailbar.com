# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

**Monaco Nail Bar** — a business landing page for monaconailbar.com, part of the Bookngon multi-tenant platform. The page lives at `bookngon.com/salons/monaco-nail-bar` and is served under the `monaconailbar.com` domain.

## Commands

```bash
npm install      # install deps
npm run dev      # dev server at localhost:3000
npm run build    # production build (Next.js ISR, revalidate=300)
npm run lint     # ESLint
npm run start    # serve production build
```

## Architecture

**Stack:** Next.js 14 (App Router) · TypeScript · Tailwind CSS · `next/font/google`

**Routing:**
- `/` → `app/page.tsx` — renders the Monaco Nail Bar page directly (SSG + ISR, no redirect)

**Data flow:**
- `lib/api.ts → getSalon()` loads the salon named by `SALON_SLUG` (`lib/site.ts`, from
  `NEXT_PUBLIC_SALON_SLUG`, default `monaco-nail-bar`): `business-info` first, then
  `categories-services`, `google-reviews` and the gift card catalog by its id. `mapBusinessToSalon` converts the wire
  shapes (`types/business.ts`) into the `Salon` view model.
- **There is no static salon data.** Everything about the salon comes from the API. A field the salon
  left blank is hidden, never filled in from code.
- When the API can't give the salon (no base URL, bad signature, unknown slug, down), `getSalon`
  logs a `Salon API:` line with the status and returns null; pages throw and `app/error.tsx` shows a
  Book button. The layout must keep rendering with a null salon. Services, reviews
  and gift cards are optional: if only they fail, their sections are hidden.
- `services` are the bookable service *categories*, one card each on the home page.
- **Google reviews are API-owned**, synced by the backend once the salon connects Google in the
  partners app. `salon.googleReviews` holds the newest 4 and 5 star reviews, while `overall` covers
  every rating, so never label the list "latest reviews". It is undefined when there are none.
  Never call Google from here, and keep `aggregateRating` out of the JSON-LD (Google's rules).
- `getSalon` is wrapped in React `cache()` — it's called from `generateMetadata`, `RootLayout`,
  and `page.tsx` on every render.
- **Website content (`website_settings`) is API-owned.** Staff edit it in the partners app;
  `mapWebsite` turns it into `salon.website` (hero copy, slides, Markdown about, SEO,
  `google_maps_url`, `show_*` section toggles). The `*_url` socials come
  from here — a null URL hides that icon. `website_settings: null` means "not published":
  `salon.website` is `undefined` and the page renders the default template (no hero, all
  sections on, no social links). Never treat null as an error.
- Slides arrive pre-filtered (active, in schedule) and sorted — never filter by date client-side.
  Because they expire on their own, pages are `force-dynamic` and the business-info, services
  and reviews fetches are `no-store`. Gift cards are cached for 3600 seconds.
- `about_body` and `policies_body` are untrusted Markdown: render them only through
  `SafeMarkdown` (`react-markdown` with `skipHtml` + `rehype-sanitize`). `AboutSection` and
  `PoliciesSection` (`#policies`, plus a footer link) are hidden when their body is empty.
  `policies_body` is the website's policy text, not `online_booking.policy`. All other text
  fields are plain text.
- `website_url` drives canonical and `og:url`. When published with a null `website_url`, both
  are omitted; when unpublished, the hardcoded `SITE_URL` stays.
- `contact.instagram/facebook/tiktok` are full URLs, not handles.
- The Text button (`FloatingActionBar`) uses `contact.smsNumber`, the salon's Twilio number, so messages
  reach the partners app's SMS inbox. Never text `contact.phone`: it may be a landline.
- **Menu pictures (`menus`) are API-owned**, uploaded in the partners app under Business → Menu
  pictures. `/menu` shows them with `MenuViewer`. With no menus every Menu link is
  hidden and `/menu` says to call or book. `/menu/services` and `/menu/drinks` redirect to `/menu`.

**SEO + Schema:**
- `app/layout.tsx` — exports `generateMetadata` (OG, Twitter, canonical) and injects a `<script type="application/ld+json">` `BeautySalon` schema.
  When published, title/description/OG image come from `salon.website.seo`
  (`seo_title || name` ≤70, `seo_description || description` ≤160, `slides[0] || logo`).

**Component tree** (all in `components/salon/`):
```
PromoBanner          ← 'use client', dismissible top bar
Navigation           ← 'use client', sticky + hamburger
HeroSection          ← 'use client', full-bleed slideshow from website.slides (published only)
TrustStrip           ← static trust signals row
ServicesGrid         ← 3→2→1 col card grid, hover overlay
AboutSection         ← sanitized Markdown about_body (published + non-empty only)
PoliciesSection      ← sanitized Markdown policies_body (published + non-empty only)
WhyChooseUs          ← dark bg section, 3-card USP (#why-us)
Gallery              ← masonry CSS grid, first image row-span-2
HoursContact         ← full-bleed 2-panel split (light/mauve)
BookingCTA           ← centred CTA + badge row
Footer               ← 4-col, Bookngon credit
FloatingBookButton   ← fixed mobile-only CTAv
```

**Types:**
- `types/salon.ts` — view model consumed by components: `Salon`, `SalonServiceCategory`, `SalonPhoto`, `SalonHours`, `SalonContact`, `SalonGoogleReviews`
- `types/business.ts` — API wire shape: `BusinessInfo`, `OperatingHour`, `BusinessOnlineBooking`, `BusinessBanner`, `BusinessInfoResponse`
- `types/gallery.ts` — `BusinessGalleryImage` · `types/payment.ts` — `CurrencyType`

Components only ever see `Salon`. Keep API field names out of `components/`.

## Design tokens (Tailwind custom colors)

| Token         | Hex       | Usage                           |
|---------------|-----------|---------------------------------|
| `cream`       | `#FBF7F4` | Page background                 |
| `cream-200`   | `#F0E8E2` | Trust strip, hours panel        |
| `blush`       | `#E8B4BC` | Accents on dark backgrounds     |
| `mauve`       | `#C97D8A` | Primary CTA, highlights         |
| `mauve-dark`  | `#A85F6E` | Hover state for mauve           |
| `charcoal`    | `#2D2828` | Body text                       |
| `ink`         | `#1C1818` | Dark sections (Why / Footer)    |

**Fonts:** Cormorant Garamond (`font-serif`, headings) + DM Sans (`font-sans`, body) via `next/font/google` CSS variables.

## What is still written in code

Not salon data, so not in the API: `SITE_URL` and `SITE_NAME` (`lib/site.ts`), SEO keywords, map
coordinates and amenities (`app/layout.tsx`), and the marketing copy in `WhyChooseUs`, `TrustStrip`
and `BookingCTA`. `show_team` is mapped to
`website.sections.team`, but there is no team section yet.

## Environment

Copy `.env.example` → `.env`. Never commit real keys — `.env` is gitignored.
No Google key is needed.
