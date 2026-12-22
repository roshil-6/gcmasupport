'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import HexagonBackground from '@/components/HexagonBackground'
import { thankYouSearchPath } from '@/lib/thank-you-path'

const inputClass =
  'w-full rounded-lg border border-gold-metallic/35 bg-[#f9f2e7]/30 px-3.5 py-2 text-[#2a241d] placeholder:text-gray-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-gold-metallic'
const labelClass = 'mb-1 block text-sm font-medium text-[#2a241d]'
const sectionTitle = 'text-base font-bold text-[#6e531d] mb-3'

/** Same eligibility questions as the nursing form, minus the nursing-only question. */
const QUESTIONS = [
  {
    name: 'q2RequiresFinancialSupportForMigration',
    label: 'Do you require financial support for migration-related assistance?',
  },
  {
    name: 'q3SalaryBelowEligibilityThreshold',
    label: 'Is your current salary below the basic income threshold required for financial eligibility?',
  },
  {
    name: 'q4UnderstandsGenuineNeedOnly',
    label:
      'Do you understand that this support is intended only for individuals in genuine need, and that any misuse of this welfare initiative is strictly discouraged?',
  },
]

export default function FinancialAidPage() {
  const router = useRouter()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setIsSubmitting(true)
    setError(null)
    try {
      const res = await fetch('/api/submissions/financial-aid-general', {
        method: 'POST',
        body: new FormData(e.currentTarget),
      })
      const data = await res.json().catch(() => ({}))
      if (res.ok && data.success) {
        router.push(thankYouSearchPath('financial-aid-general'))
      } else {
        throw new Error(data.error || data.message || 'Submission failed. Please try again.')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Submission failed. Please try again.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <main className="relative min-h-screen">
      <HexagonBackground />

      <nav className="relative z-20 pt-6 px-4">
        <div className="max-w-3xl mx-auto">
          <Link href="/" className="inline-flex items-center text-gold-metallic hover:text-gold-bright transition-colors">
            ← Back to Home
          </Link>
        </div>
      </nav>

      <section className="relative z-10 px-4 pb-10 pt-4">
        <div className="max-w-3xl mx-auto space-y-6">
          <header className="rounded-2xl bg-[#3d1f0a] px-6 py-6 text-center shadow-xl md:px-10">
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-[#e2b457]">GCMA – Social Welfare</p>
            <h1 className="mt-3 text-3xl font-extrabold md:text-4xl" style={{ color: '#ffffff' }}>
              Apply for Financial Aid
            </h1>
            <p className="mt-3 text-[#f3dfb4]">For anyone in genuine need of support for migration-related assistance.</p>
          </header>

          <form
            onSubmit={handleSubmit}
            className="space-y-6 rounded-2xl border border-gold-metallic/35 bg-white p-5 shadow-lg md:p-7"
          >
            <div>
              <h2 className={sectionTitle}>Your details</h2>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="fa-fullName" className={labelClass}>
                    Full name *
                  </label>
                  <input id="fa-fullName" name="fullName" required autoComplete="name" className={inputClass} />
                </div>
                <div>
                  <label htmlFor="fa-email" className={labelClass}>
                    Email *
                  </label>
                  <input id="fa-email" name="email" type="email" required autoComplete="email" className={inputClass} />
                </div>
                <div>
                  <label htmlFor="fa-phone" className={labelClass}>
                    Contact number *
                  </label>
                  <input id="fa-phone" name="contactNumber" type="tel" required autoComplete="tel" className={inputClass} />
                </div>
                <div>
                  <label htmlFor="fa-orgId" className={labelClass}>
                    Identification number of the organisation you have applied through *
                  </label>
                  <input id="fa-orgId" name="organizationIdentificationNumber" required className={inputClass} />
                </div>
              </div>
            </div>

            <div>
              <h2 className={sectionTitle}>Eligibility</h2>
              <p className="-mt-2 mb-3 text-sm text-[#6d5a3a]">Please answer each question with Yes or No.</p>
              <div className="space-y-3">
                {QUESTIONS.map((q, i) => (
                  <fieldset key={q.name} className="rounded-xl border border-gold-metallic/30 bg-[#f9f2e7]/40 p-4">
                    <legend className="sr-only">{q.label}</legend>
                    <p className="text-sm font-medium text-[#2a241d]" aria-hidden>
                      {i + 1}. {q.label} *
                    </p>
                    <div className="mt-2 flex gap-6">
                      {['yes', 'no'].map((v) => (
                        <label key={v} className="inline-flex cursor-pointer items-center gap-2 text-sm text-[#2a241d]">
                          <input type="radio" name={q.name} value={v} required className="h-4 w-4 accent-gold-metallic" />
                          {v === 'yes' ? 'Yes' : 'No'}
                        </label>
                      ))}
                    </div>
                  </fieldset>
                ))}
              </div>
            </div>

            {error ? <p className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p> : null}

            <div className="text-center">
              <button
                type="submit"
                disabled={isSubmitting}
                className="btn-gold px-8 py-3 text-base font-semibold disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isSubmitting ? 'Submitting…' : 'Submit application'}
              </button>
              <p className="mt-2 text-xs text-[#6d5a3a]">All fields marked * are required.</p>
            </div>
          </form>
        </div>
      </section>
    </main>
  )
}
