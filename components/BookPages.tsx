'use client'

import { Children, useCallback, useEffect, useRef, useState, type ReactNode } from 'react'

type Props = {
  /** One child per book page. */
  children: ReactNode
  /** Short names shown in the page picker, same order as children. */
  titles: string[]
}

const TURN_MS = 650
/** Fraction of the drag (relative to 75% of the page width) needed to complete a turn. */
const COMMIT_PROGRESS = 0.3
/** Release speed (px/ms) that counts as a flick and completes the turn. */
const FLICK_SPEED = 0.45
/** Horizontal trackpad travel (px) that turns a page. */
const WHEEL_TURN_PX = 60

function toRoman(n: number): string {
  const map: [number, string][] = [[10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']]
  let out = ''
  for (const [v, r] of map) {
    while (n >= v) {
      out += r
      n -= v
    }
  }
  return out
}

/**
 * Shows one full-screen "page" at a time and turns pages like a book.
 * Turn by swiping: drag with a finger or mouse and the page follows, or swipe
 * sideways on a trackpad. Arrow keys and the contents list also work. Vertical
 * scrolling stays inside a page that is taller than the screen. Every page stays
 * in the DOM so content remains crawlable and in-page `#anchors` still work.
 */
export default function BookPages({ children, titles }: Props) {
  const pages = Children.toArray(children)
  const total = pages.length
  const [current, setCurrent] = useState(0)
  const [pickerOpen, setPickerOpen] = useState(false)
  /** The page that is physically flipping right now (gets a solid paper background). */
  const [moving, setMoving] = useState<number | null>(null)
  const lockRef = useRef(false)
  const pageRefs = useRef<(HTMLDivElement | null)[]>([])
  const rootRef = useRef<HTMLDivElement>(null)
  const [hintHidden, setHintHidden] = useState(false)
  const drag = useRef<{
    pointerId: number
    startX: number
    startY: number
    active: boolean
    dir: 1 | -1
    el: HTMLElement | null
    under: HTMLElement | null
    width: number
    progress: number
    lastX: number
    lastT: number
    speed: number
  } | null>(null)
  const suppressClick = useRef(false)
  const wheel = useRef({ acc: 0, blockedUntil: 0 })

  const goTo = useCallback(
    (index: number) => {
      const next = Math.max(0, Math.min(total - 1, index))
      if (next === current || lockRef.current) return
      lockRef.current = true
      // Forward: the old page flips away. Backward: the new page flips back in.
      setMoving(next > current ? current : next)
      setCurrent(next)
      setPickerOpen(false)
      setHintHidden(true)
      window.setTimeout(() => {
        lockRef.current = false
        setMoving(null)
      }, TURN_MS)
    },
    [current, total]
  )

  // Reset inner scroll of the page we land on.
  useEffect(() => {
    const el = pageRefs.current[current]
    if (el) el.scrollTop = 0
  }, [current])

  // Lock the document scroll while the book is mounted.
  useEffect(() => {
    const html = document.documentElement
    const prevHtml = html.style.overflow
    const prevBody = document.body.style.overflow
    html.style.overflow = 'hidden'
    document.body.style.overflow = 'hidden'
    return () => {
      html.style.overflow = prevHtml
      document.body.style.overflow = prevBody
    }
  }, [])

  // `#anchor` links (e.g. /#break-the-silence) open the page that holds the anchor.
  useEffect(() => {
    const openHash = () => {
      const id = decodeURIComponent(window.location.hash.replace('#', ''))
      if (!id) return
      const target = document.getElementById(id)
      const host = target?.closest<HTMLElement>('[data-book-page]')
      if (host) {
        lockRef.current = false
        setCurrent(Number(host.dataset.bookPage))
      }
    }
    openHash()
    window.addEventListener('hashchange', openHash)
    return () => window.removeEventListener('hashchange', openHash)
  }, [])

  // Keyboard.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null
      if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return
      if (['ArrowRight', 'PageDown'].includes(e.key) || (e.key === ' ' && !e.shiftKey)) {
        e.preventDefault()
        goTo(current + 1)
      } else if (['ArrowLeft', 'PageUp'].includes(e.key) || (e.key === ' ' && e.shiftKey)) {
        e.preventDefault()
        goTo(current - 1)
      } else if (e.key === 'Home') {
        goTo(0)
      } else if (e.key === 'End') {
        goTo(total - 1)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [current, goTo, total])

  // ---------- Drag / swipe to turn (mouse, touch and pen) ----------
  const NO_SWIPE = 'input, textarea, select, [contenteditable="true"], [data-no-swipe]'

  const scrollsSideways = (el: Element | null) => {
    for (let n = el; n && n !== rootRef.current; n = n.parentElement) {
      if (n.scrollWidth > n.clientWidth + 2) {
        const ox = getComputedStyle(n).overflowX
        if (ox === 'auto' || ox === 'scroll') return true
      }
    }
    return false
  }

  const onPointerDown = (e: React.PointerEvent) => {
    if (lockRef.current || pickerOpen) return
    if (e.pointerType === 'mouse' && e.button !== 0) return
    const target = e.target as Element
    if (target.closest(NO_SWIPE) || scrollsSideways(target)) return
    drag.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      active: false,
      dir: 1,
      el: null,
      under: null,
      width: rootRef.current?.clientWidth || window.innerWidth,
      progress: 0,
      lastX: e.clientX,
      lastT: e.timeStamp,
      speed: 0,
    }
  }

  const onPointerMove = (e: React.PointerEvent) => {
    const d = drag.current
    if (!d || e.pointerId !== d.pointerId) return
    const dx = e.clientX - d.startX
    const dy = e.clientY - d.startY

    if (!d.active) {
      // Vertical intent: leave it to normal scrolling.
      if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) {
        drag.current = null
        return
      }
      if (Math.abs(dx) < 10 || Math.abs(dx) < Math.abs(dy) * 1.2) return
      const dir: 1 | -1 = dx < 0 ? 1 : -1
      if ((dir === 1 && current >= total - 1) || (dir === -1 && current <= 0)) {
        drag.current = null
        return
      }
      // Forward: the current page lifts away over the next one.
      // Backward: the previous page swings back in over the current one.
      const el = pageRefs.current[dir === 1 ? current : current - 1]
      const under = pageRefs.current[dir === 1 ? current + 1 : current]
      if (!el || !under) {
        drag.current = null
        return
      }
      d.active = true
      d.dir = dir
      d.el = el
      d.under = under
      el.dataset.dragging = 'true'
      el.style.transition = 'none'
      el.style.visibility = 'visible'
      under.style.visibility = 'visible'
      rootRef.current?.classList.add('is-dragging')
      rootRef.current?.setPointerCapture(e.pointerId)
      window.getSelection()?.removeAllRanges()
      setPickerOpen(false)
    }

    const span = d.width * 0.75
    const p = Math.max(0, Math.min(1, (d.dir === 1 ? -dx : dx) / span))
    d.progress = p
    const angle = d.dir === 1 ? -100 * p : -100 * (1 - p)
    if (d.el) d.el.style.transform = 'rotateY(' + angle + 'deg)'

    const dt = e.timeStamp - d.lastT
    if (dt > 0) {
      // Positive speed = moving in the turn direction.
      const v = ((e.clientX - d.lastX) / dt) * (d.dir === 1 ? -1 : 1)
      d.speed = d.speed * 0.6 + v * 0.4
    }
    d.lastX = e.clientX
    d.lastT = e.timeStamp
  }

  const endDrag = (e: React.PointerEvent, cancelled: boolean) => {
    const d = drag.current
    if (!d || e.pointerId !== d.pointerId) return
    drag.current = null
    if (!d.active || !d.el || !d.under) return

    suppressClick.current = true
    window.setTimeout(() => {
      suppressClick.current = false
    }, 0)
    rootRef.current?.classList.remove('is-dragging')
    if (rootRef.current?.hasPointerCapture(e.pointerId)) rootRef.current.releasePointerCapture(e.pointerId)

    const commit = !cancelled && (d.progress > COMMIT_PROGRESS || d.speed > FLICK_SPEED)
    if (commit) {
      lockRef.current = false
      goTo(current + d.dir)
    }
    // Clear the inline drag styles on the next frame so the page animates from
    // where the finger left it to its final position (turned, or back flat).
    const { el, under } = d
    requestAnimationFrame(() => {
      el.style.transition = ''
      el.style.transform = ''
      el.style.visibility = ''
      under.style.visibility = ''
      window.setTimeout(() => {
        delete el.dataset.dragging
      }, TURN_MS)
    })
  }

  const onClickCapture = (e: React.MouseEvent) => {
    if (suppressClick.current) {
      e.preventDefault()
      e.stopPropagation()
      suppressClick.current = false
    }
  }

  // Two-finger sideways swipe on a trackpad.
  const onWheel = (e: React.WheelEvent) => {
    if (Math.abs(e.deltaX) <= Math.abs(e.deltaY) || Math.abs(e.deltaX) < 2) return
    if (scrollsSideways(e.target as Element)) return
    const w = wheel.current
    const now = performance.now()
    if (now < w.blockedUntil) {
      // Ignore trackpad momentum after a turn until the fingers settle.
      w.blockedUntil = now + 220
      return
    }
    w.acc += e.deltaX
    if (Math.abs(w.acc) >= WHEEL_TURN_PX) {
      const dir = w.acc > 0 ? 1 : -1
      w.acc = 0
      w.blockedUntil = now + TURN_MS
      goTo(current + dir)
    }
  }

  return (
    <div
      ref={rootRef}
      className="book-root fixed inset-0 overflow-hidden"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={(e) => endDrag(e, false)}
      // A mouse 'cancel' is the browser taking over (e.g. native drag): treat it as a release.
      onPointerCancel={(e) => endDrag(e, e.pointerType !== 'mouse')}
      onClickCapture={onClickCapture}
      onWheel={onWheel}
      // Stop the browser's own link/image dragging from hijacking a swipe.
      onDragStart={(e) => e.preventDefault()}
      aria-roledescription="book"
    >
      <div className="book-stage absolute inset-0">
        {pages.map((page, i) => {
          const state = i < current ? 'turned' : i === current ? 'current' : i === current + 1 ? 'next' : 'later'
          return (
            <div
              key={i}
              ref={(el) => {
                pageRefs.current[i] = el
              }}
              data-book-page={i}
              data-state={state}
              data-moving={moving === i ? 'true' : undefined}
              role="group"
              aria-roledescription="page"
              aria-label={`${titles[i] ?? `Page ${i + 1}`} (${i + 1} of ${total})`}
              aria-hidden={i !== current}
              // Earlier pages sit on top of later ones, like a closed book.
              style={{ zIndex: total - i }}
              className="book-page absolute inset-0 overflow-y-auto overflow-x-hidden overscroll-contain"
            >
              {page}
            </div>
          )
        })}
      </div>

      {/* First-visit hint: fades after the first turn */}
      {current < total - 1 ? (
        <div className="swipe-hint" data-hidden={hintHidden ? 'true' : 'false'} aria-hidden>
          <span className="swipe-hint-arrow">‹</span>
          Swipe
        </div>
      ) : null}

      {/* Folio + table of contents */}
      <div className="absolute bottom-4 left-3 z-[200] md:bottom-6 md:left-6">
        <button
          type="button"
          onClick={() => setPickerOpen((o) => !o)}
          aria-expanded={pickerOpen}
          aria-label={`Contents. Page ${current + 1} of ${total}: ${titles[current]}`}
          className="group flex items-baseline gap-3 rounded-full border border-[color:var(--gold-hair)] bg-[rgba(255,253,248,0.88)] px-4 py-2 shadow-[0_18px_30px_-22px_rgba(61,31,10,0.55)] backdrop-blur-md transition-colors hover:border-[color:var(--gold-line)]"
        >
          <span className="book-folio text-xl leading-none">{toRoman(current + 1)}</span>
          <span className="eyebrow hidden !text-[0.62rem] sm:inline">{titles[current]}</span>
          <span className="eyebrow !tracking-[0.18em] text-[color:var(--ink-soft)] sm:hidden">/ {toRoman(total)}</span>
        </button>
        {pickerOpen ? (
          <div data-no-swipe className="absolute bottom-full left-0 mb-3 w-72 rounded-2xl border border-[color:var(--gold-hair)] bg-[color:var(--paper)] px-5 pb-4 pt-5 shadow-[0_40px_80px_-40px_rgba(61,31,10,0.55)]">
            <p className="book-folio text-center text-lg tracking-[0.3em]">CONTENTS</p>
            <div className="ornament my-2 text-[0.6rem]">◆</div>
            <ol>
              {titles.map((t, i) => (
                <li key={t}>
                  <button
                    type="button"
                    onClick={() => {
                      lockRef.current = false
                      goTo(i)
                    }}
                    aria-current={i === current ? 'page' : undefined}
                    className={`flex w-full items-baseline py-1.5 text-left text-sm transition-colors hover:text-[color:var(--gold-line)] ${
                      i === current ? 'font-semibold text-[color:var(--gold-line)]' : 'text-[color:var(--ink)]'
                    }`}
                  >
                    <span className="book-folio w-8 shrink-0 text-base text-inherit">{toRoman(i + 1)}</span>
                    <span>{t}</span>
                    <span className="toc-leader" aria-hidden />
                    <span className="book-folio text-sm text-[color:var(--ink-soft)]">{i + 1}</span>
                  </button>
                </li>
              ))}
            </ol>
          </div>
        ) : null}
      </div>

      {/* Previous / next page buttons */}
      <div data-no-swipe className="absolute bottom-4 right-3 z-[200] flex items-center gap-2 md:bottom-6 md:right-6">
        {current > 0 ? (
          <button
            type="button"
            onClick={() => {
              lockRef.current = false
              goTo(0)
            }}
            aria-label="Back to first page"
            title="Home"
            className="book-turn-btn"
          >
            <svg className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24" aria-hidden>
              <path strokeLinecap="round" strokeLinejoin="round" d="M3 11l9-8 9 8M5 9.5V20h5v-6h4v6h5V9.5" />
            </svg>
          </button>
        ) : null}
        <button
          type="button"
          onClick={() => goTo(current - 1)}
          disabled={current <= 0}
          aria-label="Previous page"
          className="book-turn-btn"
        >
          <svg className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24" aria-hidden>
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
          </svg>
        </button>
        <button
          type="button"
          onClick={() => goTo(current + 1)}
          disabled={current >= total - 1}
          aria-label="Next page"
          className="book-turn-btn book-turn-btn-next"
        >
          <span className="hidden sm:inline">Next</span>
          <svg className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24" aria-hidden>
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
          </svg>
        </button>
      </div>

      {/* Reading progress hairline */}
      <div className="book-progress" aria-hidden>
        <span style={{ width: `${((current + 1) / total) * 100}%` }} />
      </div>
    </div>
  )
}
