import type { SeasonTheme } from '@/lib/theme'

export interface SalonHours {
  day: string
  hours: string
  closed?: boolean
  /** 24h "09:00" form, when known — lets JSON-LD skip parsing the display string. */
  opens?: string
  closes?: string
}

/** One card on the home page. */
export interface SalonServiceCategory {
  id: number
  name: string
  description: string
  image?: string
}

export interface SalonPhoto {
  url: string
  alt: string
}

export interface SalonAddress {
  street: string
  city: string
  province: string
  postalCode: string
  country: string
}

/** Text is '' when the salon hasn't set it. */
export interface SalonContact {
  phone: string
  /** "+12365550100". Absent when the salon has no SMS inbox; `phone` may be a landline. */
  smsNumber?: string
  email: string
  address: SalonAddress
  /** Full profile URLs. */
  instagram?: string
  facebook?: string
  tiktok?: string
  googleReviewUrl?: string
}

export interface SalonReview {
  id: number
  authorName: string
  authorPhotoUrl?: string
  rating: number
  text: string
  /** "2 months ago" */
  relativeTime?: string
}

export interface SalonGoogleReviews {
  /** Google's average and total, across every rating. */
  overall?: { rating: number; reviewCount: number }
  /** Only 4 and 5 star reviews, newest first. Never empty. */
  reviews: SalonReview[]
}

export interface SalonGiftCardDesign {
  id: number
  name: string
  image: string
}

export interface SalonGiftCardTheme {
  name: string
  designs: SalonGiftCardDesign[]
}

export interface SalonMenuPage {
  id: number
  url: string
  width: number
  height: number
}

/** The salon's own menu, uploaded as pictures in the partners app. */
export interface SalonMenu {
  id: number
  title: string
  pages: SalonMenuPage[]
}

export interface SalonWebsiteSlide {
  url: string
  alt: string
  title?: string
  caption?: string
}

export interface SalonWebsiteSections {
  services: boolean
  gallery: boolean
  team: boolean
  reviews: boolean
  hours: boolean
}

/** Published website content. Absent until the salon publishes from the partners app. */
export interface SalonWebsite {
  tagline?: string
  heroTitle: string
  heroSubtitle?: string
  heroCtaText: string
  /** Canonical address of this site; undefined means omit canonical/og:url. */
  url?: string
  /** Markdown bodies — untrusted, must be sanitized when rendered. */
  about?: { title: string; body: string }
  policies?: { title: string; body: string }
  seo: { title: string; description: string; image?: string }
  googleMapsUrl?: string
  sections: SalonWebsiteSections
  slides: SalonWebsiteSlide[]
  updatedAt: string
}

export interface Salon {
  slug: string
  name: string
  logo?: string
  description: string
  contact: SalonContact
  hours: SalonHours[]
  services: SalonServiceCategory[]
  photos: SalonPhoto[]
  menus: SalonMenu[]
  /** Absent when the salon has not connected Google or has no reviews to show. */
  googleReviews?: SalonGoogleReviews
  heroImage?: string
  bookingUrl: string
  firstVisitOffer?: string
  /** Sellable themes from the public catalog. Absent when gift cards are unavailable. */
  giftCards?: SalonGiftCardTheme[]
  /** Absolute URL of the booking site's gift card purchase page. */
  giftCardUrl?: string
  website?: SalonWebsite
  /** Published website theme, or "default" when the site is unpublished. */
  theme: SeasonTheme
}
