'use client'

import { useState, type MouseEvent } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import type { SalonMenu, SalonMenuPage } from '@/types/salon'
import MenuPageZoom, { type ZoomedPage } from '@/components/salon/MenuPageZoom'

interface Props {
  salonName: string
  menus: SalonMenu[]
  /** From the link. The first menu opens when there is no such menu. */
  initialMenuId?: number
  bookingUrl: string
  phone: string
}

/**
 * The salon's menu pictures, one under another at full width. Made for older
 * clients: no swiping, large buttons, a tap makes a page bigger, and Book and
 * Call never leave the screen.
 */
export default function MenuViewer({ salonName, menus, initialMenuId, bookingUrl, phone }: Props) {
  const [openId, setOpenId] = useState(initialMenuId)
  const [zoomed, setZoomed] = useState<ZoomedPage | null>(null)
  const open = menus.find(menu => menu.id === openId) ?? menus[0]

  const showMenu = (id: number) => {
    setOpenId(id)
    // Keeps the link shareable without adding a step to the Back button.
    window.history.replaceState(null, '', `/menu?menu=${id}`)
    window.scrollTo({ top: 0 })
  }

  const zoomIn = (event: MouseEvent<HTMLButtonElement>, page: SalonMenuPage, label: string) => {
    const box = event.currentTarget.getBoundingClientRect()
    // A keyboard press has no position, so it starts at the top.
    const tapped = event.detail > 0 && box.width > 0 && box.height > 0
    // One step for the Back button to undo. See MenuPageZoom.
    window.history.pushState(null, '')
    setZoomed({
      page,
      label,
      x: tapped ? (event.clientX - box.left) / box.width : 0.5,
      y: tapped ? (event.clientY - box.top) / box.height : 0,
    })
  }

  return (
    <div className="min-h-screen bg-black font-sans text-white pb-28">
      <header className="sticky top-0 z-50 bg-black border-b border-white/20">
        <div className="max-w-3xl mx-auto px-2 sm:px-4">
          <div className="flex min-h-14 items-center gap-2">
            <Link
              href="/"
              className="flex min-h-12 shrink-0 items-center gap-1 pl-1 pr-3 text-base font-medium hover:underline"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="w-6 h-6"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
                aria-hidden
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
              </svg>
              Home
            </Link>
            <h1 className="min-w-0 flex-1 truncate text-lg font-semibold">{salonName} Menu</h1>
          </div>

          {menus.length > 1 && (
            <nav aria-label="Menus" className="flex flex-wrap gap-2 px-1 pb-3">
              {menus.map(menu => (
                <button
                  key={menu.id}
                  type="button"
                  aria-current={menu.id === open.id ? 'true' : undefined}
                  onClick={() => showMenu(menu.id)}
                  className={`min-h-12 rounded-full border px-5 text-base font-medium ${
                    menu.id === open.id
                      ? 'border-white bg-white text-black'
                      : 'border-white/60 text-white hover:bg-white/15'
                  }`}
                >
                  {menu.title}
                </button>
              ))}
            </nav>
          )}
        </div>
      </header>

      <main className="max-w-3xl mx-auto">
        {open ? (
          <>
            <p className="py-3 text-center text-base text-white/85">Tap a page to make it bigger</p>
            <div className="space-y-3">
              {open.pages.map((page, i) => {
                const label = `${open.title} menu, page ${i + 1} of ${open.pages.length}`
                return (
                  <button
                    key={page.id}
                    type="button"
                    onClick={event => zoomIn(event, page, label)}
                    className="block w-full cursor-zoom-in"
                  >
                    <Image
                      src={page.url}
                      alt={label}
                      width={page.width}
                      height={page.height}
                      sizes="(max-width: 768px) 100vw, 768px"
                      priority={i === 0}
                      className="w-full h-auto"
                    />
                  </button>
                )
              })}
            </div>
            <p className="px-4 py-6 text-center text-base text-white/85">
              Prices may change. The price shown when you book applies.
            </p>
          </>
        ) : (
          <p className="px-4 py-20 text-center text-lg">
            Our menu isn&apos;t available here right now. Please call us, or see our services when you
            book online.
          </p>
        )}
      </main>

      <div className="fixed inset-x-0 bottom-0 z-50 bg-black border-t border-white/20">
        <div className="max-w-3xl mx-auto flex gap-3 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          <a
            href={bookingUrl}
            className="flex min-h-[3.25rem] flex-1 items-center justify-center rounded-lg bg-white text-lg font-semibold text-black hover:bg-white/90"
          >
            Book
          </a>
          {phone && (
            <a
              href={`tel:${phone.replace(/\D/g, '')}`}
              className="flex min-h-[3.25rem] flex-1 items-center justify-center rounded-lg border border-white/70 text-lg font-semibold text-white hover:bg-white/15"
            >
              Call
            </a>
          )}
        </div>
      </div>

      {zoomed && <MenuPageZoom zoomed={zoomed} onClose={() => setZoomed(null)} />}
    </div>
  )
}
