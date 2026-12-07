'use client'

/** Last-resort fallback if the whole site layout fails to load. Uses plain styles only. */
export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en">
      <body style={{ margin: 0, fontFamily: 'system-ui, sans-serif', background: '#fbf8f1', color: '#2a241d' }}>
        <main style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
          <div style={{ maxWidth: 420, textAlign: 'center' }}>
            <h1 style={{ fontSize: 28, margin: '0 0 12px' }}>Something went wrong</h1>
            <p style={{ margin: '0 0 20px', lineHeight: 1.5 }}>The GCMA website could not load. Please try again in a moment.</p>
            <button
              type="button"
              onClick={() => reset()}
              style={{ background: '#c9a45c', border: 0, borderRadius: 999, padding: '10px 22px', fontWeight: 600, cursor: 'pointer', marginRight: 8 }}
            >
              Try again
            </button>
            <a href="/" style={{ color: '#6e531d', fontWeight: 600 }}>Go to home</a>
          </div>
        </main>
      </body>
    </html>
  )
}
