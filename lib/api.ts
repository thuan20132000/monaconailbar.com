import { createHmac } from 'crypto'
import { cache } from 'react'
import type {
  Salon,
  SalonGiftCardTheme,
  SalonGoogleReviews,
  SalonHours,
  SalonPhoto,
  SalonWebsite,
} from '@/types/salon'
import type {
  BusinessBanner,
  BusinessInfo,
  BusinessInfoResponse,
  PublicWebsiteSettings,
} from '@/types/business'
import type { GiftCardCatalogResponse, GiftCardCatalogTheme } from '@/types/gift-card'
import { getGoogleReviews } from '@/lib/google-reviews'
import { resolveTheme } from '@/lib/theme'

const baseUrl = process.env.NEXT_PUBLIC_API_BASE_URL

export const getSalon = cache(async (slug: string): Promise<Salon> => {
  if (!baseUrl) return getStaticSalonData(slug)

  try {
    const res = await fetch(
      `${baseUrl}/api/business-booking/business-info/?business_slug=${slug}`,
      // Theme, slides, and hours are edited in the partners app and must show
      // on the next request. Amplify does not finish background ISR refreshes.
      { headers: apiSignatureHeaders('GET'), cache: 'no-store' }
    )

    if (!res.ok) {
      console.error('getSalon:: API responded', res.status)
      return getStaticSalonData(slug)
    }

    // The endpoint wraps the business record as { results, success, status_code }.
    const data = (await res.json()) as BusinessInfoResponse
    if (!data.results) {
      console.error('getSalon:: response missing results envelope')
      return getStaticSalonData(slug)
    }

    const salon = mapBusinessToSalon(slug, data.results)
    const giftCards = await getGiftCardThemes(data.results.id)
    if (!giftCards?.length) return salon

    return {
      ...salon,
      giftCards,
      giftCardUrl: giftCardPageUrl(salon.bookingUrl, salon.slug),
    }
  } catch (error) {
    console.error('getSalon:: fetch failed', error)
    return getStaticSalonData(slug)
  }
})

export async function getSalonWithGoogle(slug: string): Promise<{
  salon: Salon
  google: SalonGoogleReviews | null
}> {
  const [salon, google] = await Promise.all([getSalon(slug), getGoogleReviews()])
  if (!google) return { salon, google: null }

  return {
    salon: {
      ...salon,
      stats: {
        ...salon.stats,
        rating: google.rating,
        reviewCount: google.reviewCount,
      },
    },
    google,
  }
}

// ---------------------------------------------------------------------------
// API → view model
//
// The business-info endpoint owns contact, hours, gallery, banner and booking
// link. It has no service menu, tagline, socials or stats, so we layer the API
// values over the curated static record rather than building from scratch.
// ---------------------------------------------------------------------------
function mapBusinessToSalon(slug: string, api: BusinessInfo): Salon {
  const base = getStaticSalonData(slug)

  const photos = (api.gallery_images ?? [])
    .filter(g => g.is_active && g.media_type === 'image' && Boolean(g.image))
    .sort((a, b) => a.sort_order - b.sort_order || a.id - b.id)
    .map<SalonPhoto>(g => ({
      url: g.image as string,
      alt: g.alt_text ?? `${base.name} — gallery photo`,
    }))

  const hours = (api.operating_hours ?? []).map<SalonHours>(h => {
    const open = h.is_open && h.open_time && h.close_time
    return {
      day: h.day_name,
      hours: open ? `${formatTime(h.open_time!)} – ${formatTime(h.close_time!)}` : 'Closed',
      closed: !open,
      opens: open ? toHourMinute(h.open_time!) : undefined,
      closes: open ? toHourMinute(h.close_time!) : undefined,
    }
  })

  const description = api.description?.trim() || base.description
  const name = api.name?.trim() || base.name
  const settings = api.website_settings
  const logo = api.logo ?? undefined

  return {
    ...base,
    name,
    logo,
    slug: api.online_booking?.slug ?? base.slug,
    description,
    website: settings ? mapWebsite(settings, name, description, logo) : undefined,
    theme: settings ? resolveTheme(settings.theme) : 'default',
    contact: {
      ...base.contact,
      // Once published, the partners app owns the socials — a null URL means "hide".
      ...(settings && {
        instagram: settings.instagram_url ?? undefined,
        facebook: settings.facebook_url ?? undefined,
        tiktok: settings.tiktok_url ?? undefined,
      }),
      phone: formatPhone(api.phone_number) || base.contact.phone,
      email: api.email?.trim() || base.contact.email,
      address: {
        street: api.address ? api.address.split(',')[0].trim() : base.contact.address.street,
        city: api.city ?? base.contact.address.city,
        province: normalizeProvince(api.state_province) ?? base.contact.address.province,
        postalCode: api.postal_code ?? base.contact.address.postalCode,
        country: normalizeCountry(api.country) ?? base.contact.address.country,
      },
      googleReviewUrl: api.google_review_url ?? undefined,
    },
    hours: hours.length > 0 ? hours : base.hours,
    photos: photos.length > 0 ? photos : base.photos,
    heroImage: photos[0]?.url ?? api.logo ?? base.heroImage,
    bookingUrl: api.online_booking?.shareable_link ?? api.website ?? base.bookingUrl,
    // A hidden or expired banner means "no offer" — don't fall back to the
    // static promo string, or the site advertises something the salon retired.
    firstVisitOffer: getActiveBannerMessage(api.active_banner),
  }
}

function mapWebsite(
  s: PublicWebsiteSettings,
  name: string,
  description: string,
  logo?: string
): SalonWebsite {
  const heroTitle = s.hero_title?.trim() || name
  const aboutBody = s.about_body?.trim()
  const policiesBody = s.policies_body?.trim()
  const slides = (s.slides ?? [])
    .filter(slide => Boolean(slide.image))
    .map(slide => ({
      url: slide.image,
      alt: slide.alt_text?.trim() || heroTitle,
      title: slide.title?.trim() || undefined,
      caption: slide.caption?.trim() || undefined,
    }))

  return {
    url: s.website_url?.trim() || undefined,
    tagline: s.tagline?.trim() || undefined,
    heroTitle,
    heroSubtitle: s.hero_subtitle?.trim() || undefined,
    heroCtaText: s.hero_cta_text?.trim() || 'Book now',
    about: aboutBody
      ? { title: s.about_title?.trim() || 'About us', body: aboutBody }
      : undefined,
    policies: policiesBody
      ? { title: s.policies_title?.trim() || 'Policies', body: policiesBody }
      : undefined,
    seo: {
      title: clip(s.seo_title?.trim() || name, 70),
      description: clip(s.seo_description?.trim() || description, 160),
      image: slides[0]?.url ?? logo,
    },
    googleMapsUrl: s.google_maps_url ?? undefined,
    sections: {
      services: s.show_services,
      gallery: s.show_gallery,
      team: s.show_team,
      reviews: s.show_reviews,
      hours: s.show_hours,
    },
    slides,
    updatedAt: s.updated_at,
  }
}

function clip(text: string, max: number): string {
  return text.length <= max ? text : `${text.slice(0, max - 1).trimEnd()}…`
}

async function getGiftCardThemes(businessId: string): Promise<SalonGiftCardTheme[] | undefined> {
  if (!baseUrl || !businessId) return undefined

  try {
    const res = await fetch(
      `${baseUrl}/api/gift-card-catalog/?business_id=${businessId}`,
      { headers: apiSignatureHeaders('GET'), next: { revalidate: 3600 } }
    )

    // 404 means online gift cards are turned off. Hide the section.
    if (res.status === 404) return undefined
    if (!res.ok) {
      console.error('getGiftCardThemes:: API responded', res.status)
      return undefined
    }

    const data = (await res.json()) as GiftCardCatalogResponse
    const themes = mapGiftCardThemes(data.results?.themes ?? [])
    return themes.length > 0 ? themes : undefined
  } catch (error) {
    console.error('getGiftCardThemes:: fetch failed', error)
    return undefined
  }
}

function mapGiftCardThemes(themes: GiftCardCatalogTheme[]): SalonGiftCardTheme[] {
  return themes
    .map(theme => ({
      name: theme.name,
      sortOrder: theme.sort_order,
      designs: (theme.designs ?? [])
        .filter(design => Boolean(design.image?.trim()))
        .sort((a, b) => a.sort_order - b.sort_order)
        .map(design => ({
          id: design.id,
          name: design.name,
          image: design.image,
        })),
    }))
    .filter(theme => theme.designs.length > 0)
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map(({ name, designs }) => ({ name, designs }))
}

/**
 * `/api/` calls need X-API-KEY, X-SIGNATURE, and X-TIMESTAMP.
 * When the keys are unset, the request stays unsigned and the page falls back.
 */
function apiSignatureHeaders(method: string): Record<string, string> {
  const publicKey = process.env.API_KEY
  const secretKey = process.env.API_SIGNATURE_SECRET
  if (!publicKey || !secretKey) return {}
  const timestamp = Math.floor(Date.now() / 1000).toString()
  const signature = createHmac('sha256', secretKey)
    .update(`${method.toUpperCase()}|${timestamp}`)
    .digest('hex')
  return {
    'X-API-KEY': publicKey,
    'X-SIGNATURE': signature,
    'X-TIMESTAMP': timestamp,
  }
}

/** Booking site purchase page: https://book.bookngon.com/{slug}/gifts */
function giftCardPageUrl(bookingUrl: string, slug: string): string {
  try {
    const url = new URL(bookingUrl)
    url.pathname = `/${slug}/gifts`
    url.search = ''
    url.hash = ''
    return url.toString()
  } catch {
    return `https://book.bookngon.com/${slug}/gifts`
  }
}

function getActiveBannerMessage(banner?: BusinessBanner | null): string | undefined {
  if (!banner || !banner.is_active || !banner.is_visible) return undefined
  const now = Date.now()
  if (banner.start_at && now < Date.parse(banner.start_at)) return undefined
  if (banner.end_at && now > Date.parse(banner.end_at)) return undefined
  return banner.message?.trim() || banner.title?.trim() || undefined
}

/** "7059056789" / "+17059056789" → "(705) 905-6789" */
function formatPhone(raw: string | null): string {
  if (!raw) return ''
  const digits = raw.replace(/\D/g, '')
  const local = digits.length === 11 && digits.startsWith('1') ? digits.slice(1) : digits
  if (local.length !== 10) return raw
  return `(${local.slice(0, 3)}) ${local.slice(3, 6)}-${local.slice(6)}`
}

/** "09:00:00" → "9:00 AM" — matches the display format the components expect. */
function formatTime(raw: string): string {
  const [hStr, mStr] = raw.split(':')
  let hour = Number(hStr)
  const period = hour >= 12 ? 'PM' : 'AM'
  hour = hour % 12 || 12
  return `${hour}:${(mStr ?? '00').padStart(2, '0')} ${period}`
}

/** "09:00:00" → "09:00" */
function toHourMinute(raw: string): string {
  const [hStr, mStr] = raw.split(':')
  return `${hStr.padStart(2, '0')}:${(mStr ?? '00').padStart(2, '0')}`
}

const PROVINCE_CODES: Record<string, string> = {
  alberta: 'AB',
  'british columbia': 'BC',
  manitoba: 'MB',
  'new brunswick': 'NB',
  'newfoundland and labrador': 'NL',
  'northwest territories': 'NT',
  'nova scotia': 'NS',
  nunavut: 'NU',
  ontario: 'ON',
  'prince edward island': 'PE',
  quebec: 'QC',
  saskatchewan: 'SK',
  yukon: 'YT',
}

function normalizeProvince(raw: string | null): string | undefined {
  const value = raw?.trim()
  if (!value) return undefined
  return PROVINCE_CODES[value.toLowerCase()] ?? value
}

const COUNTRY_CODES: Record<string, string> = {
  canada: 'CA',
  'united states': 'US',
  usa: 'US',
}

function normalizeCountry(raw: string | null): string | undefined {
  const value = raw?.trim()
  if (!value) return undefined
  return COUNTRY_CODES[value.toLowerCase()] ?? value
}

// ---------------------------------------------------------------------------
// Static fallback — used when the API is unreachable, and as the base layer for
// fields the business-info endpoint does not expose (services, tagline, socials,
// stats, bookingWidgetId).
// ---------------------------------------------------------------------------
function getStaticSalonData(_slug: string): Salon {
  return {
    slug: process.env.NEXT_PUBLIC_SALON_SLUG || 'test-2',
    name: 'Monaco Nail Bar',
    tagline: "Barrie's Top Destination for Luxury Nails & Spa",
    description:
      "Monaco Nail Bar is Barrie's top destination for luxury nails and spa. Experience precision nail artistry — BIAB, Gel, Extensions & Nail Art — paired with our signature Cocktail & Mocktail experience. Our 5-star service blends expert technique with a warm, boutique atmosphere. Book your self-care moment now.",
    contact: {
      phone: '(705) 905-6789',
      email: 'monaconailbar@gmail.com',
      address: {
        street: 'E2 - 31 Commerce Park Dr',
        city: 'Barrie',
        province: 'ON',
        postalCode: 'L4N 8A4',
        country: 'CA',
      },
      instagram: 'https://instagram.com/monaconailbarbarrie',
      facebook: 'https://facebook.com/monaconailbar',
      tiktok: 'https://tiktok.com/@monaconailbarbarrie',
    },
    hours: [
      { day: 'Monday', hours: '9:00 AM – 7:00 PM' },
      { day: 'Tuesday', hours: '9:00 AM – 7:00 PM' },
      { day: 'Wednesday', hours: '9:00 AM – 7:00 PM' },
      { day: 'Thursday', hours: '9:00 AM – 7:00 PM' },
      { day: 'Friday', hours: '9:00 AM – 7:00 PM' },
      { day: 'Saturday', hours: '9:00 AM – 6:00 PM' },
      { day: 'Sunday', hours: '10:00 AM – 5:00 PM' },
    ],
    services: [
      {
        id: 'classic-manicure',
        name: 'Classic Manicure',
        description: 'Shape, buff, cuticle care, and a flawless polish finish.',
        startingPrice: 35,
        image:
          'https://i.pinimg.com/736x/05/c4/63/05c4637a6cf51dd5a56ad48dbe324c29.jpg',
      },
      {
        id: 'gel-manicure',
        name: 'Gel Manicure',
        description: 'Long-lasting gel colour with a mirror-shine finish that holds for weeks.',
        startingPrice: 55,
        image:
          'https://i.pinimg.com/736x/e9/2b/7a/e92b7a50092c920b538fd87d4c35c5f7.jpg',
      },
      {
        id: 'luxury-pedicure',
        name: 'Luxury Pedicure',
        description: 'Soak, scrub, extended massage, and polish for total relaxation.',
        startingPrice: 65,
        image:
          'https://i.pinimg.com/1200x/a6/57/c5/a657c5587cad07a39fcf7feee94a3fc4.jpg',
      },
      {
        id: 'nail-art',
        name: 'Nail Art',
        description: 'Custom designs from minimalist to bold — your vision, our craft.',
        startingPrice: 75,
        image:
          'https://i.pinimg.com/736x/05/c4/63/05c4637a6cf51dd5a56ad48dbe324c29.jpg',
      },
      {
        id: 'acrylic-extensions',
        name: 'Acrylic Extensions',
        description: 'Full sets and fills for strong, sculpted nails that last.',
        startingPrice: 90,
        image:
          'https://i.pinimg.com/736x/e9/2b/7a/e92b7a50092c920b538fd87d4c35c5f7.jpg',
      },
      {
        id: 'spa-pedicure',
        name: 'Spa Pedicure',
        description: 'Our signature spa treatment with hot stone massage and paraffin wrap.',
        startingPrice: 95,
        image:
          'https://i.pinimg.com/1200x/a6/57/c5/a657c5587cad07a39fcf7feee94a3fc4.jpg',
      },
    ],
    photos: [
      {
        url: 'https://i.pinimg.com/736x/e9/2b/7a/e92b7a50092c920b538fd87d4c35c5f7.jpg',
        alt: 'Intricate nail art design',
      },
      {
        url: 'https://i.etsystatic.com/54106546/r/il/6c3bc0/6487079503/il_1140xN.6487079503_i9lb.jpg',
        alt: 'Luxury pedicure treatment',
      },
      {
        url: 'https://i.pinimg.com/736x/76/41/38/764138e4d945c725150da1a7eb0cf9cd.jpg',
        alt: 'Gel nail manicure',
      },
      {
        url: 'https://i.pinimg.com/736x/8c/d1/e4/8cd1e4ab7a54c494e4f7ae8697473cf3.jpg',
        alt: 'Acrylic nail extensions',
      },
      {
        url: 'https://i.pinimg.com/736x/73/28/10/732810e26408494ed42330c7b2220541.jpg',
        alt: 'Classic nail polish finish',
      },
      {
        url: 'https://i.pinimg.com/1200x/a6/57/c5/a657c5587cad07a39fcf7feee94a3fc4.jpg',
        alt: 'Spa pedicure in progress',
      },
    ],
    heroImage:
      'https://i.pinimg.com/1200x/a6/57/c5/a657c5587cad07a39fcf7feee94a3fc4.jpg',
    bookingUrl: 'https://book.bookngon.com/monaco-nail-bar',
    bookingWidgetId: 'monaco-nail-bar',
    firstVisitOffer: '15% Off Your First Visit',
    stats: {
      clients: 4000,
      yearsOpen: 5,
      rating: 4.9,
      reviewCount: 400,
    },
    theme: 'default',
  }
}
