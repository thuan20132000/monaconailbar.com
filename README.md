# Monaco Nail Bar — Landing Page

Business landing page for [monaconailbar.com](https://monaconailbar.com), part of the [Bookngon](https://bookngon.com) multi-tenant platform. The page is also served at `bookngon.com/salons/monaco-nail-bar`.

## Tech Stack

- **Next.js 14** (App Router, SSG + ISR)
- **TypeScript**
- **Tailwind CSS** with custom design tokens
- **`next/font/google`** — Cormorant Garamond + DM Sans

## Getting Started

```bash
npm install
npm run dev       # dev server → http://localhost:3000
```

`/` redirects automatically to `/salons/monaco-nail-bar`.

## Commands

| Command | Description |
|---|---|
| `npm run dev` | Start development server |
| `npm run build` | Production build (ISR, revalidate = 3600s) |
| `npm run start` | Serve production build |
| `npm run lint` | Run ESLint |

## Environment Variables

Create a `.env.local` file in the project root:

```env
# Optional — connect to the live Bookngon API.
# Required, with NEXT_PUBLIC_SALON_SLUG and the API keys. See .env.example.
NEXT_PUBLIC_API_BASE_URL=https://api.bookngon.com
```

Google reviews come from the Bookngon API once the salon connects Google in the partners app (no Places API calls).

For **AWS Amplify**, set `NEXT_PUBLIC_API_BASE_URL` in **App settings → Environment variables**. `amplify.yml` writes it into `.env.production` at build time — do not commit secrets into the repo.

## Project Structure

```
app/
  page.tsx                    # Redirects / → /salons/monaco-nail-bar
  layout.tsx                  # Root layout (fonts, globals)
  globals.css
  salons/[slug]/
    layout.tsx                # generateMetadata (OG/Twitter/canonical) + JSON-LD schema
    page.tsx                  # Page entry — fetches salon data, renders components

components/salon/
  PromoBanner.tsx             # Dismissible top bar (client)
  Navigation.tsx              # Sticky header + hamburger (client)
  HeroSection.tsx             # Split layout with fade-up animations
  TrustStrip.tsx              # Trust signals row
  ServicesGrid.tsx            # 3→2→1 col card grid with hover overlay
  WhyChooseUs.tsx             # Dark-bg USP section (3 cards)
  Gallery.tsx                 # Masonry CSS grid
  HoursContact.tsx            # Full-bleed 2-panel split (hours + contact)
  BookingCTA.tsx              # Centred CTA + badge row
  Footer.tsx                  # 4-col footer with Bookngon credit
  FloatingBookButton.tsx      # Fixed mobile-only CTA (client)

lib/
  api.ts                      # getSalon() — loads the salon from the API

types/
  salon.ts                    # Salon, SalonService, SalonPhoto, SalonHours, SalonContact
```

## Data Flow

`lib/api.ts → getSalon()` loads the salon named by `NEXT_PUBLIC_SALON_SLUG` from the Bookngon API on every request. There is no static copy: if the API can't give it, the server logs a `Salon API:` line and the site shows `app/error.tsx` with a Book button.

## Design Tokens

| Token | Hex | Usage |
|---|---|---|
| `cream` | `#FBF7F4` | Page background |
| `cream-200` | `#F0E8E2` | Trust strip, hours panel |
| `blush` | `#E8B4BC` | Accents on dark backgrounds |
| `mauve` | `#C97D8A` | Primary CTA, highlights |
| `mauve-dark` | `#A85F6E` | Hover state for mauve |
| `charcoal` | `#2D2828` | Body text |
| `ink` | `#1C1818` | Dark sections (Why / Footer) |

## Before Going Live

- Set `NEXT_PUBLIC_API_BASE_URL`, `NEXT_PUBLIC_SALON_SLUG`, `API_KEY` and `API_SIGNATURE_SECRET`. The slug must exist in that API's database.
- Verify OG images and canonical URLs in `app/salons/[slug]/layout.tsx`.
- Update the `BeautySalon` JSON-LD schema with real business details.
