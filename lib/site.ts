/** What identifies this website. Everything about the salon itself comes from the API. */
export const SITE_URL = 'https://monaconailbar.com'
export const SITE_NAME = 'Monaco Nail Bar'

/** The salon to load. Set NEXT_PUBLIC_SALON_SLUG to preview another one, e.g. locally. */
export const SALON_SLUG = process.env.NEXT_PUBLIC_SALON_SLUG?.trim() || 'monaco-nail-bar'

/** Used only until the API has told us the salon's own booking link. */
export const DEFAULT_BOOKING_URL = `https://book.bookngon.com/${SALON_SLUG}`
