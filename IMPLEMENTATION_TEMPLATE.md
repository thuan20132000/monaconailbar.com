# Implement a Bookngon business landing site

You are implementing a new business website by cloning the architecture of the Monaco Nail Bar landing page (`monaconailbar.com`). Keep the data flow, section system, SEO, and theming. Replace every Monaco-specific string, image, slug, and URL with the business brief below.

Do not invent a new stack. Do not rename the view-model types. Do not put API field names inside `components/`.

`README.md`, `CLAUDE.md`, and `DESIGN.md` in the reference repo are partly out of date. Follow the rules in this file: black-and-gold default theme, home page at `/`, ISR every 300 seconds, and website content from `website_settings`.

## Business brief

Fill every field before coding. If a field is unknown, leave the static fallback honest and short. Do not copy Monaco Nail Bar copy.

- Business name:
- Slug (Bookngon `business_slug`, used in the API and booking URL):
- Public site URL (canonical, no trailing slash):
- City, province/state, country:
- Street address and postal code:
- Phone:
- Email:
- Booking URL (usually `https://book.bookngon.com/{slug}`):
- Google Maps URL:
- Latitude / longitude (for JSON-LD `geo`; omit the `geo` block if unknown):
- Instagram / Facebook / TikTok full URLs (used only while the website is unpublished):
- Tagline:
- Short description (one paragraph, used for fallback SEO and JSON-LD):
- Category for metadata (example: `Beauty & Personal Care`):
- Schema.org type (example: `BeautySalon`, `HairSalon`, `DaySpa`, `Restaurant`):
- Price range (example: `$$`):
- Currency (example: `CAD`):
- Services (6 cards: id, name, description, starting price, image URL):
- Why-us: eyebrow, heading, and 3 cards (icon, title, body):
- Trust-strip labels (3 short phrases; the live offer and gift-card labels stay dynamic):
- Footer one-line brand blurb:
- Local SEO keywords (8–15, include "{service} {city}"):
- Menu pages: yes/no. If yes, image paths for `/menu/services` and `/menu/drinks`.
- Seasonal campaign copy: none, unless this brief explicitly asks for winter/holiday extras.
- Google review snapshot: rating, review count, 3–6 reviews (author, rating, text, relative time). If none are provided, hide the reviews section.

## Stack

- Next.js 14 App Router, TypeScript, Tailwind CSS, `next/font/google`
- Fonts: Cormorant Garamond (`--font-serif`) and DM Sans (`--font-sans`)
- Markdown: `react-markdown` with `skipHtml` and `rehype-sanitize`, only through `SafeMarkdown`
- Commands: `npm install`, `npm run dev`, `npm run build`, `npm run lint`, `npm run start`
- Home page: `export const revalidate = 300`
- Deploy target: AWS Amplify. `amplify.yml` writes `NEXT_PUBLIC_API_BASE_URL`, `API_KEY`, and `API_SIGNATURE_SECRET` into `.env.production` at build time. Never commit `.env`.

## Environment

```
NEXT_PUBLIC_API_BASE_URL=https://prod.bookngon.com
API_KEY=
API_SIGNATURE_SECRET=
```

Unsigned requests (missing `API_KEY` or `API_SIGNATURE_SECRET`) must still render the static fallback. Do not crash.

## Data flow

`getSalon(slug)` in `lib/api.ts` is wrapped in React `cache()`. `generateMetadata`, the root layout, and `app/page.tsx` all call `getSalonWithGoogle(slug)`. Use one slug constant for this site. Do not leave a second fallback slug.

Fetch:

`GET ${NEXT_PUBLIC_API_BASE_URL}/api/business-booking/business-info/?business_slug={slug}`

with `next: { revalidate: 300 }`.

Sign every `/api/` request when both keys exist:

- `X-API-KEY`: public key
- `X-TIMESTAMP`: unix seconds
- `X-SIGNATURE`: HMAC-SHA256 hex of `${METHOD}|${timestamp}` using `API_SIGNATURE_SECRET`

The body is `{ results, success, status_code }`. Missing base URL, non-2xx, missing `results`, or a throw: log and return the static salon whole.

`mapBusinessToSalon` layers API data on top of `getStaticSalonData()`. The API owns contact, hours, gallery, banner, booking link, logo, name, description, and `website_settings`. Static data owns the service menu, tagline, stats, `bookingWidgetId`, and the social URLs used while the site is unpublished.

Rules that must stay true:

- `firstVisitOffer` comes only from `active_banner` when it is active, visible, and inside `start_at` / `end_at`. A hidden or expired banner means no offer. Do not fall back to the static promo string.
- `website_settings: null` means unpublished. Set `salon.website` to `undefined` and `theme` to `"default"`. That is success. Render no hero, show every section, and keep the static social URLs.
- Once published, `instagram_url` / `facebook_url` / `tiktok_url` replace the static socials. A null URL hides that icon. These fields are full URLs.
- Slides arrive pre-filtered and sorted. Do not filter them by date on the client.
- `about_body` and `policies_body` are untrusted Markdown. Render them only through `SafeMarkdown`. Hide About and Policies when the body is empty. `policies_body` is website copy. It is separate from `online_booking.policy`.
- `website_url` drives canonical and `og:url`. Published with a null `website_url`: omit both. Unpublished: use the hardcoded site URL.
- Gallery: keep active images, sort by `sort_order` then `id`. Fall back to static photos when the API list is empty.
- Hours: fall back to static hours when the API list is empty. Keep 24-hour `opens` / `closes` for JSON-LD.
- Phone display format for a 10-digit NANP number: `(705) 905-6789`.
- Booking URL: `online_booking.shareable_link`, then `website`, then the static URL.

Gift cards: `GET /api/gift-card-catalog/?business_id={id}` with `revalidate: 3600`. HTTP 404 or an empty catalog hides the section. Purchase URL is `{bookingOrigin}/{slug}/gifts`.

Google reviews: `lib/google-reviews.ts` is a static snapshot. Do not call the Places API. `getSalonWithGoogle` merges `rating` and `reviewCount` into `salon.stats`.

Components receive the `Salon` view model only. Keep wire types in `types/business.ts`, `types/gallery.ts`, `types/gift-card.ts`, and `types/payment.ts`.

## Theme

Colors are CSS variables of RGB channels so Tailwind opacity modifiers work (`text-charcoal/60`). Tokens stay named `cream`, `blush`, `mauve`, `charcoal`, and `ink` even when the default palette is black and gold. Change palettes in `app/globals.css` under `[data-theme]`. Do not hardcode hex colors in components.

`html` gets `data-theme={salon.theme}` from `resolveTheme(website_settings.theme)`. Known themes: `default`, `autumn`, `summer`, `winter`, `spring`. Unknown or unpublished resolves to `default`.

Default palette (black and gold):

| Token | RGB | Hex |
|---|---|---|
| cream | 0 0 0 | #000000 |
| cream-200 | 26 26 26 | #1a1a1a |
| blush | 232 213 163 | #e8d5a3 |
| mauve | 202 163 67 | #caa343 |
| mauve-dark | 168 137 45 | #a8892d |
| charcoal | 255 255 255 | #ffffff |
| ink | 17 17 17 | #111111 |

Seasonal palettes already exist for autumn, winter, spring, and summer. Keep them. Falling leaves render for autumn. Snow renders for winter. Respect `prefers-reduced-motion`.

If this business needs its own brand colors, add them as the `default` theme or as a new theme value that `resolveTheme` accepts. Keep the same token names.

## Page composition

`app/page.tsx` loads the salon, then:

1. Top contact banner (phone, address, book).
2. Sticky navigation. Logo, links, Book, and a Gift Cards link only when designs exist. Hide nav targets whose sections are off.
3. Hero only when `salon.website` exists. Slides, hero title, subtitle, and CTA come from the website settings.
4. Trust strip.
5. Booking section: an iframe of `{bookingUrl}/booking` if that path is how this business books. Pass the URL in. Do not hardcode another salon’s booking path.
6. Gift cards, only when the catalog returned designs.
7. Services grid, if `show_services` (default true when unpublished).
8. About, only when published Markdown exists.
9. Why choose us.
10. Gallery, if `show_gallery`.
11. Reviews, if `show_reviews` and the snapshot exists.
12. Policies, only when published Markdown exists.
13. Hours and contact. Hours panel follows `show_hours`. Contact stays.
14. Footer and a fixed mobile action bar (call and book).

Section toggles when unpublished: services, gallery, reviews, and hours all show. `show_team` is mapped and unused. Do not build a team section unless the brief asks for one.

Holiday offer, holiday notes, and a soft-opening modal are Monaco campaigns. Include them only when the brief asks.

## Routes

- `/` home
- `/menu`, `/menu/services`, `/menu/drinks` only if the brief includes menus
- `app/sitemap.ts` and `app/robots.ts` use the new site URL
- `app/layout.tsx` owns `generateMetadata` and the schema.org JSON-LD (`BeautySalon`, or the type in the brief)

Menu pages, if included, are image scans in `public/`, wrapped in `MenuShell`. Replace alt text, titles, and the address line.

## SEO

Unpublished title: `{Name} | {positioning} in {City}, {Province}`.

Unpublished description: one local sentence plus the address.

Published title and description come from `website.seo` (`seo_title` clipped to 70, `seo_description` clipped to 160, image is the first slide or the logo).

Also set Open Graph, Twitter `summary_large_image`, robots index/follow, local `business:contact_data:*` tags, keywords from the brief, and the canonical rules above.

JSON-LD includes name, description, url, telephone, email, image, price range, currency, address, opening hours, aggregate rating from stats, `sameAs` from socials and the Google review URL, `hasMap`, and a `ReserveAction` pointing at `bookingUrl`. Use API `opens` and `closes` when present. Parse display strings only for static hours. Put real coordinates in `geo`, or leave `geo` out.

## Copy that is hardcoded and must be rewritten

These strings do not come from the API. Search the new repo for the old business name, city, domain, and slug before you finish.

- `getStaticSalonData()` in `lib/api.ts`
- `lib/google-reviews.ts`
- `app/layout.tsx` keywords, `SITE_URL`, schema amenities, and coordinates
- `app/sitemap.ts`, `app/robots.ts`
- `components/salon/WhyChooseUs.tsx`
- `components/salon/TrustStrip.tsx` base labels
- `components/salon/Footer.tsx` brand blurb
- `components/salon/Gallery.tsx` subtitle
- `components/salon/BookingCTA.tsx` iframe `src` and badges
- `app/menu/**` titles, alts, and captions
- Any seasonal extra you keep

Service card images may stay as remote URLs. Add their hostnames to `images.remotePatterns` in `next.config.mjs`. Gallery and slide hosts on `*.amazonaws.com` are already allowed.

## Layout system to preserve

- Content width `max-w-7xl`, padding `px-4 sm:px-6 lg:px-8`, section padding `py-20 lg:py-28`
- Eyebrow: `text-[0.65rem] font-bold tracking-[0.22em] uppercase text-mauve` (`text-blush` on dark sections)
- H2: `font-serif text-4xl sm:text-5xl font-light`, with one emphasized word in `italic text-mauve` or `text-blush`
- Primary button: `bg-mauve text-white font-semibold rounded-full hover:bg-mauve-dark hover:scale-105 active:scale-95`
- Cards on the dark default theme: `bg-white/[0.07] rounded-2xl`
- Icons are Unicode (✓ ⊕ ◇ ♡ ✦ ◎), not an icon library
- Entrance motion: `animate-fade-up` through `animate-fade-up-4` and `animate-fade-in`
- Mobile: hamburger nav, stacked hero, 1-column services, stacked hours/contact, action bar `fixed` and `md:hidden`

## Definition of done

1. `npm run lint` and `npm run build` succeed.
2. With the API env unset, the page renders the new static business. No Monaco name, Barrie address, `monaconailbar.com`, or `monaco-nail-bar` remains.
3. With a valid API response, contact, hours, gallery, booking link, and published website content replace the static fields. Services still come from static data.
4. Unpublished `website_settings: null` shows no hero and shows services, gallery, reviews, and hours.
5. An expired banner does not show the static promo.
6. Empty about and policies bodies render nothing.
7. Gift-card 404 hides gift cards in the nav, trust strip, booking badges, and page.
8. Canonical is the site URL when unpublished, the published `website_url` when set, and omitted when published with a null URL.
9. The booking iframe and gift-card link use this business’s booking origin and slug.
10. Desktop and mobile both show a working Book action, a readable nav, and no overlapping fixed bars.
