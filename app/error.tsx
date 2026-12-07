'use client'

import { useEffect } from 'react'
import Link from 'next/link'

/** Shown if a page hits an unexpected error, so visitors never see a blank screen. */
export default function PageError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error('Page error:', error)
  }, [error])

  return (
    <main className="flex min-h-screen items-center justify-center px-6 py-16">
      <div className="max-w-md rounded-2xl border border-gold-metallic/35 bg-white p-8 text-center shadow-xl">
        <p className="eyebrow">GCMA – Together for Humanity</p>
        <h1 className="mt-3 font-display text-3xl text-[#2a241d]">Something went wrong</h1>
        <p className="mt-3 text-[#4a4238]">
          This page could not load properly. Please try again. If you were filling in a form, your details were not sent.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button type="button" onClick={() => reset()} className="btn-gold px-6 py-2.5 text-sm">
            Try again
          </button>
          <Link href="/" className="btn-gold-outline px-6 py-2.5 text-sm">
            Go to home
          </Link>
        </div>
      </div>
    </main>
  )
}
