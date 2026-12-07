import { NEWS_ITEMS, outletLogo } from '@/lib/news-items'

/** A running strip of real Indian media reports. Pauses on hover/focus; static for reduced motion. */
export default function NewsTicker() {
  const items = NEWS_ITEMS
  const row = (hidden: boolean) =>
    items.map((n, i) => (
      <a
        key={(hidden ? 'b' : 'a') + i}
        href={n.url}
        target="_blank"
        rel="noopener noreferrer"
        tabIndex={hidden ? -1 : undefined}
        aria-hidden={hidden || undefined}
        className="news-ticker-item"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={outletLogo(n.url)} alt="" width={20} height={20} loading="lazy" className="news-ticker-logo" />
        <span className="news-ticker-outlet">{n.outlet}</span>
        <span className="news-ticker-title">{n.title}</span>
        {n.date ? <span className="news-ticker-date">{n.date}</span> : null}
      </a>
    ))

  return (
    <section aria-label="Migration safety in the news" className="news-ticker">
      <div className="news-ticker-label">
        In the news
      </div>
      <div className="news-ticker-viewport">
        <div className="news-ticker-track">
          {row(false)}
          {row(true)}
        </div>
      </div>
    </section>
  )
}
