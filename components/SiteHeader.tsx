'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { FinancialAidBox, contactChannels, helpGroups, helpServiceLinks, trainingLinks } from '@/components/HeroPathButtons'

type PrimaryNavLink = { href: string; label: string; compactLabel?: string }

const primaryLinks: PrimaryNavLink[] = [
  { href: '/', label: 'Home' },
  { href: '/about', label: 'About Us' },
  { href: '/gcma-projects', label: 'GCMA Projects', compactLabel: 'Projects' },
]


/** Staff-only shortcut: tap the GCMA logo this many times quickly to open the admin login. */
const STAFF_TAPS = 5
const STAFF_TAP_WINDOW_MS = 3000

/** Counts quick taps on the logo; on the last one it unlocks and opens the admin login. */
function useStaffTaps() {
  const router = useRouter()
  const taps = useRef<number[]>([])
  return (e: React.MouseEvent) => {
    const now = Date.now()
    taps.current = [...taps.current.filter((t) => now - t < STAFF_TAP_WINDOW_MS), now]
    if (taps.current.length < STAFF_TAPS) return
    taps.current = []
    e.preventDefault()
    document.cookie = 'gcma-staff=1; path=/; max-age=2592000; samesite=lax'
    router.push('/admin/login')
  }
}

const mobileNavLinkClass =
  'block border-b border-[color:var(--gold-hair)] px-1 py-3.5 font-display text-xl text-[color:var(--espresso)] transition-colors hover:text-[color:var(--gold-line)]'

export default function SiteHeader() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [mobileSection, setMobileSection] = useState<'help' | 'services' | null>(null)
  const onLogoTap = useStaffTaps()

  const closeMobileMenu = () => {
    setMobileMenuOpen(false)
    setMobileSection(null)
  }

  useEffect(() => {
    document.body.style.overflow = mobileMenuOpen ? 'hidden' : ''
    return () => {
      document.body.style.overflow = ''
    }
  }, [mobileMenuOpen])

  return (
    <>
      <div 
        className={`fixed left-0 right-0 top-0 z-[160] w-full px-6 py-4 flex items-center justify-between transition-all duration-300 ease-out md:hidden ${
          mobileMenuOpen
            ? 'bg-transparent'
            : 'mobile-nav-header backdrop-blur-md'
        }`}
      >
        <Link 
          href="/" 
          className="wordmark text-lg"
          onClick={(e) => {
            closeMobileMenu()
            onLogoTap(e)
          }}
        >
          GCMA
        </Link>
        <button
          type="button"
          className="rounded-full border border-[color:var(--gold-line)] px-4 py-1.5 text-[0.68rem] font-semibold uppercase tracking-[0.22em] text-[color:var(--espresso)]"
          aria-expanded={mobileMenuOpen}
          aria-controls="hero-mobile-menu"
          onClick={() => setMobileMenuOpen((open) => !open)}
        >
          {mobileMenuOpen ? 'Close' : 'Menu'}
        </button>
      </div>

      {mobileMenuOpen ? (
        <div
          id="hero-mobile-menu"
          className="fixed inset-0 z-50 overflow-y-auto bg-[color:var(--ivory)] px-6 pb-28 pt-20 md:hidden transition-all duration-300 ease-out"
        >
          <nav aria-label="Mobile primary navigation">
            {primaryLinks.map((link) => (
              <Link key={link.href} href={link.href} className={mobileNavLinkClass} onClick={closeMobileMenu}>
                {link.label}
              </Link>
            ))}

            <Link href="/volunteer" className={`${mobileNavLinkClass} !text-[color:var(--gold-line)]`} onClick={closeMobileMenu}>
              Volunteer with GCMA
            </Link>

            {([
              [
                'help',
                'I need help',
                [{ title: 'Reach us', links: contactChannels }],
              ],
              [
                'services',
                'Explore our services',
                [
                  { title: 'Community service · free', links: helpGroups.flatMap((g) => g.links) },
                  { title: 'Our services', links: helpServiceLinks },
                  { title: 'Our services · Training & courses', links: trainingLinks },
                ],
              ],
            ] as const).map(([key, label, groups]) => (
              <div key={key}>
                <button
                  type="button"
                  className={`${mobileNavLinkClass} w-full text-left`}
                  aria-expanded={mobileSection === key}
                  onClick={() => setMobileSection((cur) => (cur === key ? null : key))}
                >
                  {label}
                </button>
                {mobileSection === key ? (
                  <div className="pl-4 [&_a]:!font-sans [&_a]:!text-sm">
                    {groups.map((g, gi) => (
                      <div key={g.title ?? gi}>
                        {g.title ? <p className="eyebrow mt-4">{g.title}</p> : null}
                        {g.links.map((link) => (
                          <Link key={link.href} href={link.href} className={mobileNavLinkClass} onClick={closeMobileMenu}>
                            {link.label}
                          </Link>
                        ))}
                      </div>
                    ))}
                    {key === 'services' ? <FinancialAidBox onNavigate={closeMobileMenu} /> : null}
                  </div>
                ) : null}
              </div>
            ))}
          </nav>
        </div>
      ) : null}

      <nav aria-label="Primary" className="site-header-bar fixed inset-x-0 top-0 z-[160] hidden md:block">
        <div className="mx-auto flex h-16 w-full max-w-7xl items-center justify-between gap-6 px-6 lg:px-10">
          <Link href="/" className="group flex shrink-0 flex-col leading-none" aria-label="GCMA home" onClick={onLogoTap}>
            <span className="wordmark text-xl lg:text-2xl">GCMA</span>
            <span className="eyebrow mt-1 hidden !text-[0.52rem] !tracking-[0.3em] lg:block">Together for humanity</span>
          </Link>

          <div className="flex min-w-0 items-center gap-x-5 overflow-x-auto [-ms-overflow-style:none] [scrollbar-width:none] lg:gap-x-8 [&::-webkit-scrollbar]:hidden">
            {primaryLinks.map((link) => (
              <Link key={link.href} href={link.href} className="nav-link-lux" aria-current={link.href === '/' ? 'page' : undefined}>
                {link.compactLabel ? (
                  <>
                    <span className="text-inherit xl:hidden">{link.compactLabel}</span>
                    <span className="hidden text-inherit xl:inline">{link.label}</span>
                  </>
                ) : (
                  link.label
                )}
              </Link>
            ))}
          </div>

          <Link href="/volunteer" className="btn-gold shrink-0 px-6 py-2.5 text-sm">
            Volunteer
          </Link>
        </div>
      </nav>
    </>
  )
}
