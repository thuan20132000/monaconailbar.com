import type { Metadata } from 'next'
import { Cormorant_Garamond, DM_Sans } from 'next/font/google'
import { clip, getSalon } from '@/lib/api'
import { getGoogleReviews } from '@/lib/google-reviews'
import { SITE_NAME, SITE_URL } from '@/lib/site'
import type { Salon, SalonGoogleReviews } from '@/types/salon'
import FallingLeaves from '@/components/salon/FallingLeaves'
import Snowfall from '@/components/salon/Snowfall'
import './globals.css'

const cormorant = Cormorant_Garamond({
  subsets: ['latin'],
  weight: ['300', '400', '500', '600', '700'],
  style: ['normal', 'italic'],
  variable: '--font-serif',
  display: 'swap',
})

const dmSans = DM_Sans({
  subsets: ['latin'],
  weight: ['300', '400', '500', '600', '700'],
  variable: '--font-sans',
  display: 'swap',
})

// Theme is applied on <html> here. Render per request so a partners-app
// change is not stuck behind the ISR cache.
export const dynamic = 'force-dynamic'

export async function generateMetadata(): Promise<Metadata> {
  const salon = await getSalon()
  if (!salon) return { metadataBase: new URL(SITE_URL), title: SITE_NAME }
  const { name, contact, heroImage, website } = salon
  const city = contact.address.city
  const province = contact.address.province

  const title = website
    ? website.seo.title
    : `${name} | Luxury Nail Salon & Spa in ${city}, ${province}`
  const description = website
    ? website.seo.description
    : clip(salon.description || `Book your next visit to ${name} in ${city}, ${province} online.`, 160)

  const imageUrl = website?.seo.image ?? heroImage
  const images = imageUrl ? [{ url: imageUrl, alt: website?.slides[0]?.alt ?? name }] : undefined

  const keywords = [
    // Primary local intent
    `nail salon ${city}`,
    `nail bar ${city}`,
    `luxury nail salon ${city}`,
    `nail salon ${city} ${province}`,
    `nail salon near me ${city}`,
    // Services
    `BIAB nails ${city}`,
    `gel manicure ${city}`,
    `gel nails ${city}`,
    `acrylic nail extensions ${city}`,
    `nail art ${city}`,
    `spa pedicure ${city}`,
    `nail extensions ${city}`,
    // Brand USP
    `cocktail nail salon ${city}`,
    `mocktail nail bar ${city}`,
    `luxury nail spa ${province}`,
    // Brand
    name,
    'Monaco Nail Bar',
    'Monaco Nail Bar Barrie',
    // Generic high-volume
    'nail salon near me',
    'gel nails near me',
    'nail art near me',
    'BIAB nails near me',
    'luxury nail salon',
    '5 star nail salon',
    'best nail salon Barrie Ontario',
  ]

  // Published: website_url is authoritative and may be null, which means omit canonical/og:url.
  const canonicalUrl = website ? website.url : SITE_URL

  return {
    metadataBase: new URL(SITE_URL),
    title,
    description,
    keywords,
    authors: [{ name, url: SITE_URL }],
    creator: name,
    publisher: name,
    category: 'Beauty & Personal Care',
    icons: {
      icon: '/favicon.ico',
      apple: '/apple-touch-icon.png',
    },

    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        'max-image-preview': 'large',
        'max-snippet': -1,
        'max-video-preview': -1,
      },
    },

    openGraph: {
      title,
      description,
      url: canonicalUrl,
      siteName: name,
      locale: 'en_CA',
      type: 'website',
      images,
    },

    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images,
    },

    alternates: canonicalUrl ? { canonical: canonicalUrl } : undefined,

    other: {
      'pinterest-rich-pin': 'true',
      'og:street-address': contact.address.street,
      'og:locality': city,
      'og:region': province,
      'og:postal-code': contact.address.postalCode,
      'og:country-name': 'Canada',
      'og:phone_number': contact.phone,
      'og:email': contact.email,
      'business:contact_data:street_address': contact.address.street,
      'business:contact_data:locality': city,
      'business:contact_data:region': province,
      'business:contact_data:postal_code': contact.address.postalCode,
      'business:contact_data:country_name': 'Canada',
      'business:contact_data:phone_number': contact.phone,
      'business:contact_data:website': canonicalUrl ?? SITE_URL,
    },
  }
}

/** Structured data for search engines. */
function buildJsonLd(salon: Salon, google: SalonGoogleReviews | null) {
  const { name, contact, hours, heroImage, website } = salon

  const openingHoursSpecification = hours
    .filter(h => h.opens && h.closes)
    .map(h => ({
      '@type': 'OpeningHoursSpecification',
      dayOfWeek: `https://schema.org/${h.day}`,
      opens: h.opens,
      closes: h.closes,
    }))

  const sameAs = [
    contact.facebook ?? null,
    contact.instagram ?? null,
    contact.tiktok ?? null,
    contact.googleReviewUrl ?? null,
  ].filter(Boolean)

  return {
    '@context': 'https://schema.org',
    '@type': 'BeautySalon',
    name,
    description: salon.description || undefined,
    url: website?.url ?? SITE_URL,
    telephone: contact.phone || undefined,
    email: contact.email || undefined,
    image: website?.seo.image ?? heroImage,
    priceRange: '$$',
    currenciesAccepted: 'CAD',
    paymentAccepted: 'Cash, Credit Card, Debit Card',
    address: {
      '@type': 'PostalAddress',
      streetAddress: contact.address.street,
      addressLocality: contact.address.city,
      addressRegion: contact.address.province,
      postalCode: contact.address.postalCode,
      addressCountry: contact.address.country,
    },
    geo: {
      '@type': 'GeoCoordinates',
      latitude: 44.3547,
      longitude: -79.6901,
    },
    openingHoursSpecification,
    aggregateRating: google
      ? {
          '@type': 'AggregateRating',
          ratingValue: google.rating,
          reviewCount: google.reviewCount,
          bestRating: 5,
          worstRating: 1,
        }
      : undefined,
    amenityFeature: [
      { '@type': 'LocationFeatureSpecification', name: 'Free Parking', value: true },
      { '@type': 'LocationFeatureSpecification', name: 'Online Booking', value: true },
      { '@type': 'LocationFeatureSpecification', name: 'Cocktail & Mocktail Experience', value: true },
    ],
    sameAs,
    hasMap:
      website?.googleMapsUrl ??
      `https://maps.google.com/?q=${encodeURIComponent(
        `${contact.address.street}, ${contact.address.city}, ${contact.address.province}`
      )}`,
    potentialAction: {
      '@type': 'ReserveAction',
      target: {
        '@type': 'EntryPoint',
        urlTemplate: salon.bookingUrl,
        actionPlatform: [
          'https://schema.org/DesktopWebPlatform',
          'https://schema.org/MobileWebPlatform',
        ],
      },
      result: {
        '@type': 'Reservation',
        name: 'Book Nail Appointment',
      },
    },
  }
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // Without a salon the page itself fails and app/error.tsx shows inside this layout.
  const [salon, google] = await Promise.all([getSalon(), getGoogleReviews()])
  const theme = salon?.theme ?? 'default'

  return (
    <html lang="en" data-theme={theme} className={`${cormorant.variable} ${dmSans.variable}`}>
      <body>
        <FallingLeaves theme={theme} />
        <Snowfall theme={theme} />
        {salon && (
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: JSON.stringify(buildJsonLd(salon, google)) }}
          />
        )}
        {children}
      </body>
    </html>
  )
}
