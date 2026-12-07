import Link from 'next/link'

export default function NotFound() {
  return (
    <main className="flex min-h-screen items-center justify-center px-6 py-16">
      <div className="max-w-md rounded-2xl border border-gold-metallic/35 bg-white p-8 text-center shadow-xl">
        <p className="eyebrow">404</p>
        <h1 className="mt-3 font-display text-3xl text-[#2a241d]">Page not found</h1>
        <p className="mt-3 text-[#4a4238]">The page you are looking for does not exist or has moved.</p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link href="/" className="btn-gold px-6 py-2.5 text-sm">Go to home</Link>
          <Link href="/contact" className="btn-gold-outline px-6 py-2.5 text-sm">Contact us</Link>
        </div>
      </div>
    </main>
  )
}
