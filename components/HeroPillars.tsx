import Link from 'next/link'

type Pillar = { href: string; title: string; note: string }

const PILLARS: Pillar[] = [
  { href: '/services#immigration-fraud', title: 'Scam reporting', note: 'Confidential help against fake agents' },
  { href: '/charity-support', title: 'Charity & medical aid', note: 'Free support for families in need' },
  { href: '/study-abroad', title: 'Study or Migrate', note: 'Through GCMA-Monitored Migration Agents & Lawyers' },
  { href: '/nursing-registration', title: 'Nursing registration', note: 'Nine countries, NCLEX guidance' },
]

/**
 * Four highlights under the hero buttons, set like a printed index:
 * a gold rule, a number, the title and one line of detail. Each opens its area of the site.
 */
export default function HeroPillars() {
  return (
    <ol className="hero-index grid grid-cols-2 gap-x-6 gap-y-5 lg:grid-cols-4 lg:gap-x-10">
      {PILLARS.map((p, i) => (
        <li key={p.href}>
          <Link href={p.href} className="hero-index-item group">
            <span className="hero-index-num">{String(i + 1).padStart(2, '0')}</span>
            <span className="hero-index-title">
              {p.title}
              <span aria-hidden className="hero-index-arrow">→</span>
            </span>
            <span className="hero-index-note">{p.note}</span>
          </Link>
        </li>
      ))}
    </ol>
  )
}
