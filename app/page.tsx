import dynamic from 'next/dynamic'
import Hero from '@/components/Hero'
import HomeSeoIntro from '@/components/HomeSeoIntro'
import JsonLd from '@/components/JsonLd'
import Link from 'next/link'
import CoreServicesSection from '@/components/CoreServicesSection'
import BookPages from '@/components/BookPages'
import NewsTicker from '@/components/NewsTicker'
import SiteHeader from '@/components/SiteHeader'
import { webPageJsonLd } from '@/lib/seo-jsonld'
import { SITE_DESCRIPTION, SITE_NAME } from '@/lib/seo'
import {
  OFFICE_ADDRESS_LINES,
  OFFICE_MAPS_URL,
  OFFICE_PHONE_DISPLAY,
  OFFICE_PHONE_TEL,
  OFFICE_PHONE_WHATSAPP,
} from '@/lib/contact-channels'

const StudyAbroadSection = dynamic(() => import('@/components/StudyAbroadSection'))
const BeliefStatementSection = dynamic(() => import('@/components/BeliefStatementSection'))
const WeListenSection = dynamic(() => import('@/components/WeListenSection'))
const HumanitarianAidSection = dynamic(() => import('@/components/HumanitarianAidSection'))
const BreakTheSilenceSection = dynamic(() => import('@/components/BreakTheSilenceSection'))

const BOOK_TITLES = [
  'Welcome',
  'Who we are',
  'What we do',
  'Study abroad',
  'Our belief',
  'We listen',
  'Humanitarian aid',
  'Break the Silence',
  'Contact & legal',
]

/** Centers a section vertically on its book page; tall content scrolls inside the page. */
function Sheet({ children }: { children: React.ReactNode }) {
  return <div className="book-sheet flex min-h-full flex-col justify-center pb-20 pt-20 md:pb-14 md:pt-20">{children}</div>
}

export default function Home() {
  const homeWebPage = webPageJsonLd({
    path: '/',
    title: `${SITE_NAME} | Justice, Protection & Empowerment`,
    description: SITE_DESCRIPTION,
  })

  return (
    <main className="relative min-h-screen">
      <JsonLd data={homeWebPage} />
      <SiteHeader />
      <BookPages titles={BOOK_TITLES}>
      <Hero />
      <Sheet><HomeSeoIntro /></Sheet>
      <Sheet><CoreServicesSection /></Sheet>
      <Sheet><StudyAbroadSection /></Sheet>
      <Sheet><BeliefStatementSection /></Sheet>
      <Sheet><WeListenSection /></Sheet>
      <Sheet><HumanitarianAidSection /></Sheet>
      <Sheet><BreakTheSilenceSection /></Sheet>

      {/* Footer: legal disclosure + site map, then a dark band with office and phone */}
      <Sheet>
      <footer className="relative z-10 px-4 pt-8">
        <div className="mx-auto max-w-5xl space-y-6 text-center">
          <div className="glass-card mx-auto max-w-3xl space-y-3 rounded-lg p-6 text-left">
            <p className="text-gold-metallic font-semibold">Legal Disclosure</p>
            <p className="text-sm text-white leading-relaxed">
              GCMA authorizes the National Human Rights and Humanitarian Federation (NHRF) to report migration-related scams and fraudulent practices as a community welfare venture.
            </p>
            <p className="text-sm text-white/90 leading-relaxed">
              GCMA publishes migration awareness resources for study abroad applicants, overseas nurses,
              skilled workers, and families seeking lawful visa, travel, and settlement pathways.
            </p>
          </div>
          <nav aria-label="Site map" className="text-sm">
            <p className="text-gold-metallic/80 font-semibold mb-3">Explore</p>
            <ul className="flex flex-wrap justify-center gap-x-4 gap-y-2 text-white/80">
              <li><Link href="/about" className="hover:text-gold-metallic">About</Link></li>
              <li><Link href="/services" className="hover:text-gold-metallic">Services</Link></li>
              <li><Link href="/study-abroad" className="hover:text-gold-metallic">Study abroad</Link></li>
              <li><Link href="/nursing-registration" className="hover:text-gold-metallic">Nursing registration</Link></li>
              <li><Link href="/migration-advice" className="hover:text-gold-metallic">Migration advice</Link></li>
              <li><Link href="/charity-support" className="hover:text-gold-metallic">Charity support</Link></li>
              <li><Link href="/contact" className="hover:text-gold-metallic">Contact</Link></li>
            </ul>
          </nav>

          <div className="site-footer-band rounded-2xl px-6 py-6 text-left md:px-8">
            <div className="grid gap-6 md:grid-cols-[1.4fr_1fr_auto] md:items-center">
              <address className="not-italic">
                <p className="footer-band-eyebrow">Kochi office</p>
                <p className="mt-1.5 text-sm leading-relaxed">
                  {OFFICE_ADDRESS_LINES.join(', ')}
                </p>
                <a href={OFFICE_MAPS_URL} target="_blank" rel="noopener noreferrer" className="footer-band-link mt-2 inline-block">
                  Open in Google Maps ↗
                </a>
              </address>
              <div>
                <p className="footer-band-eyebrow">Call or WhatsApp</p>
                <a href={OFFICE_PHONE_TEL} className="mt-1 block font-display text-2xl">
                  {OFFICE_PHONE_DISPLAY}
                </a>
                <div className="mt-2 flex gap-3">
                  <a href={OFFICE_PHONE_TEL} className="footer-band-link">Call</a>
                  <span aria-hidden className="footer-band-dot">·</span>
                  <a href={OFFICE_PHONE_WHATSAPP} target="_blank" rel="noopener noreferrer" className="footer-band-link">WhatsApp</a>
                </div>
              </div>
              <p className="text-xs leading-relaxed md:max-w-[12rem] md:text-right" style={{ color: 'rgba(251,248,241,0.6)' }}>
                © {new Date().getFullYear()} Global Council for Migration Awareness and Social Welfare (GCMA)
              </p>
            </div>
          </div>
        </div>
      </footer>
      </Sheet>
      </BookPages>
      <div className="news-bar">
        <NewsTicker />
        <a href={OFFICE_MAPS_URL} target="_blank" rel="noopener noreferrer" className="news-bar-address">
          <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
            <path d="M12 2a7 7 0 00-7 7c0 5.25 7 13 7 13s7-7.75 7-13a7 7 0 00-7-7zm0 9.5A2.5 2.5 0 1112 6.5a2.5 2.5 0 010 5z" />
          </svg>
          <span className="news-bar-address-label">Kochi office</span>
          <span className="truncate">{OFFICE_ADDRESS_LINES.join(', ')}</span>
        </a>
      </div>
    </main>
  )
}
