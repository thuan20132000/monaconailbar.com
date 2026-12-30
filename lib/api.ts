import { createHmac } from 'crypto'
import { cache } from 'react'
import type {
  Salon,
  SalonGiftCardTheme,
  SalonGoogleReviews,
  SalonHours,
  SalonMenu,
  SalonPhoto,
  SalonServiceCategory,
  SalonWebsite,
} from '@/types/salon'
import type {
  BusinessBanner,
  BusinessInfo,
  PublicGoogleReviews,
  PublicMenu,
  PublicWebsiteSettings,
  ServiceCategory,
} from '@/types/business'
import type { GiftCardCatalogResponse, GiftCardCatalogTheme } from '@/types/gift-card'
import { DEFAULT_BOOKING_URL, SALON_SLUG } from '@/lib/site'
import { resolveTheme } from '@/lib/theme'

const baseUrl = process.env.NEXT_PUBLIC_API_BASE_URL

/**
 * The salon, from the backend. Null when it can't be loaded; the reason is logged.
 * There is no static copy to fall back to: it hid errors and showed old details.
 */
export const getSalon = cache(async (): Promise<Salon | null> => {
  // Theme, slides, hours and menus are edited in the partners app and must show on the
  // next request. Amplify does not finish background ISR refreshes.
  const info = await fetchApi<BusinessInfo>(
    `/api/business-booking/business-info/?business_slug=${encodeURIComponent(SALON_SLUG)}`,
    { cache: 'no-store' }
  )
  if (!info) return null

  const [categories, reviews, giftCards] = await Promise.all([
    fetchApi<ServiceCategory[]>(
      `/api/business-booking/categories-services/?business_id=${info.id}`,
      { cache: 'no-store' }
    ),
    fetchApi<PublicGoogleReviews>(
      `/api/business-booking/google-reviews/?business_id=${info.id}`,
      { cache: 'no-store' }
    ),
    getGiftCardThemes(info.id),
  ])

  const salon = {
    ...mapBusinessToSalon(info, categories ?? []),
    googleReviews: reviews ? mapGoogleReviews(reviews) : undefined,
  }
  if (!giftCards?.length) return salon
  return { ...salon, giftCards, giftCardUrl: giftCardPageUrl(salon.bookingUrl, salon.slug) }
})

/** A signed GET. Returns `results`, or null after logging what went wrong. */
async function fetchApi<T>(path: string, init: RequestInit): Promise<T | null> {
  if (!baseUrl) {
    console.error('Salon API: NEXT_PUBLIC_API_BASE_URL is not set')
    return null
  }
  try {
    const res = await fetch(`${baseUrl}${path}`, {
      ...init,
      headers: apiSignatureHeaders('GET'),
      signal: AbortSignal.timeout(10_000),
    })
    const body = await res.text()
    if (!res.ok) {
      console.error(`Salon API: ${path} responded ${res.status}`, body.slice(0, 300))
      return null
    }
    // Every endpoint wraps its data as { results, success, status_code }.
    const { results } = JSON.parse(body) as { results?: T }
    if (!results) console.error(`Salon API: ${path} has no results`)
    return results ?? null
  } catch (error) {
    console.error(`Salon API: ${path} failed`, error)
    return null
  }
}

// ---------------------------------------------------------------------------
// API → view model
// ---------------------------------------------------------------------------
function mapBusinessToSalon(api: BusinessInfo, categories: ServiceCategory[]): Salon {
  const name = api.name.trim()
  const description = api.description?.trim() ?? ''
  const settings = api.website_settings
  const logo = api.logo ?? undefined

  const photos = (api.gallery_images ?? [])
    .filter(g => g.is_active && g.media_type === 'image' && Boolean(g.image))
    .sort((a, b) => a.sort_order - b.sort_order || a.id - b.id)
    .map<SalonPhoto>(g => ({
      url: g.image as string,
      alt: g.alt_text ?? `${name} — gallery photo`,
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

  return {
    slug: api.online_booking?.slug ?? SALON_SLUG,
    name,
    logo,
    description,
    website: settings ? mapWebsite(settings, name, description, logo) : undefined,
    theme: settings ? resolveTheme(settings.theme) : 'default',
    contact: {
      // Set with the website content, so they show once it is published.
      instagram: settings?.instagram_url ?? undefined,
      facebook: settings?.facebook_url ?? undefined,
      tiktok: settings?.tiktok_url ?? undefined,
      phone: formatPhone(api.phone_number),
      smsNumber: api.twilio_phone_number?.replace(/[^\d+]/g, '') || undefined,
      email: api.email?.trim() ?? '',
      address: {
        street: api.address?.split(',')[0].trim() ?? '',
        city: api.city?.trim() ?? '',
        province: normalizeProvince(api.state_province) ?? '',
        postalCode: api.postal_code?.trim() ?? '',
        country: normalizeCountry(api.country) ?? '',
      },
      googleReviewUrl: api.google_review_url ?? undefined,
    },
    hours,
    services: categories.filter(category => category.services.length > 0).map(mapCategory),
    photos,
    menus: (api.menus ?? []).map(mapMenu),
    heroImage: photos[0]?.url ?? logo,
    bookingUrl: api.online_booking?.shareable_link || DEFAULT_BOOKING_URL,
    firstVisitOffer: getActiveBannerMessage(api.active_banner),
  }
}

/** The home page shows one card per category; the full list is on the booking site. */
function mapCategory(category: ServiceCategory): SalonServiceCategory {
  const names = category.services.map(service => service.name)
  const more = names.length - 3
  return {
    id: category.id,
    name: category.name,
    description:
      category.description?.trim() ||
      names.slice(0, 3).join(', ') + (more > 0 ? ` and ${more} more` : ''),
    image: category.image ?? category.services.find(service => service.image)?.image ?? undefined,
  }
}

function mapMenu(menu: PublicMenu): SalonMenu {
  return {
    id: menu.id,
    title: menu.title,
    pages: menu.pages.map(page => ({
      id: page.id,
      url: page.image,
      width: page.width ?? 900,
      height: page.height ?? 1200,
    })),
  }
}

function mapGoogleReviews(api: PublicGoogleReviews): SalonGoogleReviews | undefined {
  if (api.reviews.length === 0) return undefined
  return {
    overall:
      api.average_rating !== null && api.total_review_count !== null
        ? { rating: api.average_rating, reviewCount: api.total_review_count }
        : undefined,
    reviews: api.reviews.map(review => ({
      id: review.id,
      authorName: review.author_name || 'Google user',
      authorPhotoUrl: review.author_photo_url || undefined,
      rating: review.rating,
      text: review.text,
      relativeTime: review.created_at ? timeAgo(review.created_at) : undefined,
    })),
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

export function clip(text: string, max: number): string {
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

/** "2026-10-28T15:00:00Z" → "2 months ago" */
function timeAgo(iso: string): string {
  const days = Math.max(0, Math.floor((Date.now() - Date.parse(iso)) / 86_400_000))
  const format = new Intl.RelativeTimeFormat('en', { numeric: 'auto' })
  if (days < 7) return format.format(-days, 'day')
  if (days < 30) return format.format(-Math.floor(days / 7), 'week')
  if (days < 365) return format.format(-Math.floor(days / 30), 'month')
  return format.format(-Math.floor(days / 365), 'year')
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
