'use client'

import { useEffect, useRef } from 'react'
import Image from 'next/image'
import type { SalonMenuPage } from '@/types/salon'

export interface ZoomedPage {
  page: SalonMenuPage
  label: string
  /** Where the client tapped, from 0 to 1 across and down the page. */
  x: number
  y: number
}

/** One menu page, about twice as large, that scrolls in every direction. */
export default function MenuPageZoom({ zoomed, onClose }: { zoomed: ZoomedPage; onClose: () => void }) {
  const { page, label, x, y } = zoomed
  const dialog = useRef<HTMLDialogElement>(null)
  const scroller = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!dialog.current?.open) dialog.current?.showModal()
    const element = scroller.current
    if (!element) return
    // Start at the part that was tapped.
    element.scrollLeft = x * element.scrollWidth - element.clientWidth / 2
    element.scrollTop = y * element.scrollHeight - element.clientHeight / 2
  }, [x, y])

  // MenuViewer adds a history step when it opens this, so the phone's Back button
  // closes the picture instead of leaving the menu.
  useEffect(() => {
    window.addEventListener('popstate', onClose)
    return () => window.removeEventListener('popstate', onClose)
  }, [onClose])

  return (
    <dialog
      ref={dialog}
      aria-label={label}
      onCancel={event => {
        event.preventDefault()
        window.history.back()
      }}
      className="m-0 h-dvh max-h-none w-screen max-w-none bg-black p-0 text-white"
    >
      <div className="flex h-full flex-col">
        <div className="flex items-center justify-between gap-3 border-b border-white/20 px-4 py-2 pt-[max(0.5rem,env(safe-area-inset-top))]">
          <p className="min-w-0 text-base">{label}</p>
          <button
            type="button"
            onClick={() => window.history.back()}
            className="min-h-12 shrink-0 rounded-lg bg-white px-5 text-base font-semibold text-black"
          >
            Close
          </button>
        </div>
        <div ref={scroller} className="flex-1 overflow-auto overscroll-contain">
          <Image
            src={page.url}
            alt={label}
            width={page.width}
            height={page.height}
            unoptimized // the full-size photo, so small text stays sharp
            className="mx-auto h-auto w-[220vw] max-w-[1400px]"
          />
        </div>
      </div>
    </dialog>
  )
}
