'use client'

import { useEffect } from 'react'
import { DEFAULT_BOOKING_URL, SITE_NAME } from '@/lib/site'

/** Shown when the salon can't be loaded. Clients can still book. */
export default function ErrorPage({ error }: { error: Error }) {
  useEffect(() => {
    console.error(error)
  }, [error])

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-6 bg-black px-4 text-center font-sans text-white">
      <h1 className="font-serif text-4xl">{SITE_NAME}</h1>
      <p className="max-w-md text-lg">
        We can&apos;t show this page right now. You can still book online, or try again in a minute.
      </p>
      <div className="flex w-full max-w-md flex-col gap-3 sm:flex-row">
        <a
          href={DEFAULT_BOOKING_URL}
          className="flex min-h-[3.25rem] flex-1 items-center justify-center rounded-lg bg-white text-lg font-semibold text-black hover:bg-white/90"
        >
          Book
        </a>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="min-h-[3.25rem] flex-1 rounded-lg border border-white/70 text-lg font-semibold hover:bg-white/15"
        >
          Try again
        </button>
      </div>
    </main>
  )
}
