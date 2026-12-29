import type { Metadata } from 'next'
import { getSalon } from '@/lib/api'
import { SITE_URL } from '@/lib/site'
import MenuViewer from '@/components/salon/MenuViewer'

export const dynamic = 'force-dynamic'

interface Props {
  searchParams: { menu?: string | string[] }
}

export async function generateMetadata(): Promise<Metadata> {
  const salon = await getSalon()
  if (!salon) return {}
  const { name, contact, menus, website } = salon
  const { city, province } = contact.address
  const titles = menus.map(menu => menu.title).join(', ')
  const title = `Menu | ${name} — ${city}, ${province}`
  const description = `See the menu at ${name} in ${city}, ${province}${titles ? `: ${titles}` : ''}. Look through it, then book online.`
  // Same rule as the home page: published with no address means no canonical.
  const siteUrl = website ? website.url : SITE_URL
  const url = siteUrl && `${siteUrl.replace(/\/$/, '')}/menu`
  const cover = menus[0]?.pages[0]

  // Without its own values the page inherits the home page's address.
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      title,
      description,
      url,
      siteName: name,
      locale: 'en_CA',
      type: 'website',
      images: cover ? [{ url: cover.url, alt: `${name} menu` }] : undefined,
    },
  }
}

export default async function MenuPage({ searchParams }: Props) {
  const salon = await getSalon()
  if (!salon) throw new Error('The salon could not be loaded. See the "Salon API" log line above.')
  const { menus, name, bookingUrl, contact } = salon

  return (
    <MenuViewer
      salonName={name}
      menus={menus}
      initialMenuId={Number(searchParams.menu)}
      bookingUrl={bookingUrl}
      phone={contact.phone}
    />
  )
}
