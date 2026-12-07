'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import HexagonBackground from '@/components/HexagonBackground'
import { thankYouSearchPath } from '@/lib/thank-you-path'
import { prepareSubmissionFormData } from '@/lib/prepare-submission-form-data'

const RULES = [
  'This registration is strictly for GCMA membership.',
  'Membership does not authorize individuals to independently organize or conduct charity activities in the name of GCMA.',
  'Any member wishing to initiate, participate in, coordinate, or organize a charity project, humanitarian programme, or community service initiative under GCMA must first inform the GCMA authority.',
  'No member is permitted to promote fundraising, collect donations or raise funds in the name of GCMA.',
  'Written approval must be obtained from the authorized GCMA authority before undertaking any activity.',
  "All members must respect GCMA's rules, regulations, policies, and decisions.",
  'Students under 18 years of age must have parent/guardian consent for membership and participation in approved activities.',
]

const CATEGORIES = [
  'Doctor / Nurse',
  'Healthcare Worker',
  'Qualified Professional (Other Sector)',
  'Student (14 - 21 Years)',
  'Student (10 - 13 Years)',
]

const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-', 'Not sure']

const inputClass =
  'w-full rounded-lg border border-gold-metallic/35 bg-[#f9f2e7]/30 px-3.5 py-2 text-[#2a241d] placeholder:text-gray-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-gold-metallic disabled:opacity-60'
const labelClass = 'mb-1 block text-sm font-medium text-[#2a241d]'
const sectionTitle = 'text-base font-bold text-[#6e531d] mb-3'
const fileClass =
  'w-full rounded-lg border border-gold-metallic/35 bg-[#f9f2e7]/30 px-3 py-2 text-sm text-[#2a241d] focus:outline-none focus:ring-2 focus:ring-gold-metallic file:mr-3 file:rounded-md file:border-0 file:bg-gold-metallic file:px-3 file:py-1.5 file:text-sm file:font-semibold file:text-black hover:file:bg-gold-bright'

const ID_TYPES = ['Aadhaar card', 'Passport', 'Driving licence', 'Voter ID', 'PAN card', 'School / college ID card', 'Other government ID']
const ID_MAX_MB = 10
const PHOTO_MAX_MB = 5
const SIGNATURE_MAX_MB = 5

/** Rejects an oversized file right away instead of after a slow upload. */
function checkFile(e: React.ChangeEvent<HTMLInputElement>, maxMb: number): boolean {
  const input = e.target
  const f = input.files?.[0]
  if (f && f.size > maxMb * 1024 * 1024) {
    alert(`"${f.name}" is larger than ${maxMb} MB. Please choose a smaller file.`)
    input.value = ''
    return false
  }
  return !!f
}

function ageFrom(dob: string): number | null {
  const d = new Date(dob)
  if (!dob || Number.isNaN(d.getTime())) return null
  return Math.floor((Date.now() - d.getTime()) / (365.25 * 24 * 3600 * 1000))
}

export default function VolunteerPage() {
  const router = useRouter()
  const [dob, setDob] = useState('')
  const [category, setCategory] = useState('')
  /** The form unlocks only after the rules & regulations are accepted. */
  const [acceptedTerms, setAcceptedTerms] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [photoPreview, setPhotoPreview] = useState<string | null>(null)
  const [signaturePreview, setSignaturePreview] = useState<string | null>(null)

  const age = useMemo(() => ageFrom(dob), [dob])
  const needsGuardian = age !== null ? age < 18 : category.startsWith('Student')

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!acceptedTerms) {
      setError('Please read and accept the rules & regulations first.')
      return
    }
    setIsSubmitting(true)
    setError(null)
    try {
      const body = await prepareSubmissionFormData(new FormData(e.currentTarget), 'volunteer-membership')
      const res = await fetch('/api/submissions/volunteer-membership', {
        method: 'POST',
        body,
      })
      const data = await res.json().catch(() => ({}))
      if (res.ok && data.success) {
        router.push(thankYouSearchPath('volunteer-membership'))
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
        <div className="max-w-5xl mx-auto">
          <Link href="/" className="inline-flex items-center text-gold-metallic hover:text-gold-bright transition-colors">
            ← Back to Home
          </Link>
        </div>
      </nav>

      <section className="relative z-10 px-4 pb-10 pt-4">
        <div className="max-w-6xl mx-auto space-y-6">
          <header className="rounded-2xl bg-[#3d1f0a] px-6 py-6 text-center shadow-xl md:px-10">
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-[#e2b457]">GCMA – Together for Humanity</p>
            <h1 className="mt-3 text-3xl font-extrabold md:text-4xl" style={{ color: '#ffffff' }}>Volunteer Membership Registration</h1>
            <p className="mt-3 text-[#f3dfb4]">Together We Care • Together We Serve</p>
          </header>

          <div className="grid gap-6 lg:grid-cols-[1fr_1.5fr] lg:items-start">
            {/* Purpose + rules */}
            <div className="space-y-5">
              <figure className="relative overflow-hidden rounded-2xl border border-gold-metallic/35 bg-white shadow-lg">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/home/seo-intro.jpg"
                  alt="Volunteers handing out water, aid and medicine"
                  className="aspect-[16/8] w-full object-cover object-[center_30%]"
                  loading="eager"
                  decoding="async"
                />
                <figcaption
                  className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#2b1606]/85 via-[#2b1606]/40 to-transparent px-5 pb-4 pt-10"
                >
                  <span className="block text-[0.62rem] font-semibold uppercase tracking-[0.22em]" style={{ color: '#e2b457' }}>
                    Together for Humanity
                  </span>
                  <span className="mt-1 block font-display text-lg leading-snug" style={{ color: '#fbf8f1' }}>
                    Give your time. Change a life.
                  </span>
                </figcaption>
              </figure>

              <div className="rounded-2xl border border-gold-metallic/35 bg-white p-5 shadow-lg">
                <h2 className={sectionTitle}>Membership purpose</h2>
                <p className="text-[#4a4238] leading-relaxed">
                  GCMA welcomes doctors, nurses, healthcare workers, qualified professionals from all sectors, and
                  students to become members of GCMA – Together for Humanity.
                </p>
                <p className="mt-3 text-[#4a4238] leading-relaxed">
                  Membership provides an opportunity to be associated with GCMA and support its humanitarian vision.
                </p>
              </div>

              <div className="rounded-2xl border border-gold-metallic/35 bg-white p-5 shadow-lg">
                <h2 className={sectionTitle}>Important rules &amp; regulations</h2>
                <ol className="list-decimal space-y-1.5 pl-5 text-[0.82rem] text-[#2a241d] leading-relaxed">
                  {RULES.map((r) => (
                    <li key={r}>{r}</li>
                  ))}
                </ol>
                <label
                  className={`mt-4 flex cursor-pointer items-start gap-3 rounded-xl border-2 p-3 text-sm font-semibold transition-colors ${
                    acceptedTerms ? 'border-[#1f5d3a] bg-[#1f5d3a]/5 text-[#1f5d3a]' : 'border-gold-metallic bg-[#f9f2e7] text-[#2a241d]'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={acceptedTerms}
                    onChange={(e) => {
                      setAcceptedTerms(e.target.checked)
                      setError(null)
                    }}
                    className="mt-0.5 h-5 w-5 shrink-0 accent-[#1f5d3a]"
                  />
                  I have read and agree to the Important Rules &amp; Regulations above.
                </label>
              </div>
            </div>

            {/* Form */}
            <form
              onSubmit={handleSubmit}
              aria-disabled={!acceptedTerms}
              className="relative space-y-6 rounded-2xl border border-gold-metallic/35 bg-white p-5 shadow-xl md:p-6"
            >
              {!acceptedTerms ? (
                <div className="sticky top-4 z-10 -mx-2 rounded-xl border border-gold-metallic/60 bg-[#fff8e8] px-4 py-3 text-center text-sm font-semibold text-[#6e531d] shadow">
                  Please read and accept the rules &amp; regulations to start this form.
                </div>
              ) : null}
              <fieldset disabled={isSubmitting || !acceptedTerms} className={`space-y-3 ${acceptedTerms ? '' : 'opacity-50'}`}>
                <legend className={sectionTitle}>1. Personal details</legend>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor="fullName" className={labelClass}>Full name *</label>
                    <input id="fullName" name="fullName" required className={inputClass} />
                  </div>
                  <div>
                    <label htmlFor="email" className={labelClass}>Email</label>
                    <input id="email" name="email" type="email" className={inputClass} />
                  </div>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor="dateOfBirth" className={labelClass}>Date of birth *</label>
                    <input
                      id="dateOfBirth"
                      name="dateOfBirth"
                      type="date"
                      required
                      value={dob}
                      onChange={(e) => setDob(e.target.value)}
                      max={new Date().toISOString().slice(0, 10)}
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label htmlFor="gender" className={labelClass}>Gender *</label>
                    <select id="gender" name="gender" required defaultValue="" className={inputClass}>
                      <option value="" disabled>Select</option>
                      <option>Female</option>
                      <option>Male</option>
                      <option>Other</option>
                      <option>Prefer not to say</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="bloodGroup" className={labelClass}>Blood group</label>
                    <select id="bloodGroup" name="bloodGroup" defaultValue="" className={inputClass}>
                      <option value="">Select</option>
                      {BLOOD_GROUPS.map((b) => (
                        <option key={b}>{b}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="mobile" className={labelClass}>Mobile / WhatsApp *</label>
                    <input id="mobile" name="mobile" type="tel" required className={inputClass} />
                  </div>
                </div>
                <div>
                  <label htmlFor="address" className={labelClass}>Address *</label>
                  <textarea id="address" name="address" rows={2} required className={`${inputClass} resize-none`} />
                </div>
              </fieldset>

              <fieldset disabled={isSubmitting || !acceptedTerms} className={`grid gap-2 sm:grid-cols-2 ${acceptedTerms ? '' : 'opacity-50'}`}>
                <legend className={sectionTitle}>2. Membership category *</legend>
                {CATEGORIES.map((c) => (
                  <label key={c} className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-gold-metallic/25 px-3 py-2 text-sm text-[#2a241d] hover:bg-[#f9f2e7]/60 has-[:checked]:border-[#6e531d] has-[:checked]:bg-[#f9f2e7]">
                    <input
                      type="radio"
                      name="category"
                      value={c}
                      required
                      checked={category === c}
                      onChange={() => setCategory(c)}
                      className="accent-[#6e531d]"
                    />
                    {c}
                  </label>
                ))}
              </fieldset>

              <fieldset disabled={isSubmitting || !acceptedTerms} className={`space-y-3 ${acceptedTerms ? '' : 'opacity-50'}`}>
                <legend className={sectionTitle}>3. Educational / professional details</legend>
                <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="qualification" className={labelClass}>Qualification / Class *</label>
                  <input id="qualification" name="qualification" required className={inputClass} />
                </div>
                <div>
                  <label htmlFor="institution" className={labelClass}>School / College / Workplace *</label>
                  <input id="institution" name="institution" required className={inputClass} />
                </div>
                </div>
              </fieldset>

              <fieldset disabled={isSubmitting || !acceptedTerms} className={`space-y-3 ${acceptedTerms ? '' : 'opacity-50'}`}>
                <legend className={sectionTitle}>4. Documents</legend>
                <div className="grid gap-4 sm:grid-cols-[1fr_auto]">
                  <div className="space-y-3">
                    <div>
                      <label htmlFor="idProofType" className={labelClass}>ID proof type *</label>
                      <select id="idProofType" name="idProofType" required defaultValue="" className={inputClass}>
                        <option value="" disabled>Select</option>
                        {ID_TYPES.map((t) => (
                          <option key={t}>{t}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label htmlFor="idProof" className={labelClass}>Upload ID proof *</label>
                      <input
                        id="idProof"
                        name="idProof"
                        type="file"
                        required
                        accept="image/jpeg,image/png,image/webp,image/heic,image/heif,.pdf"
                        onChange={(e) => checkFile(e, ID_MAX_MB)}
                        className={fileClass}
                      />
                      <p className="mt-1 text-xs text-[#6b6157]">PDF or photo of the ID (front side, clearly readable). Max {ID_MAX_MB} MB.</p>
                    </div>
                    <div>
                      <label htmlFor="photo" className={labelClass}>Passport-size photo *</label>
                      <input
                        id="photo"
                        name="photo"
                        type="file"
                        required
                        accept="image/jpeg,image/png,image/webp,image/heic,image/heif"
                        onChange={(e) => {
                          const ok = checkFile(e, PHOTO_MAX_MB)
                          const f = e.target.files?.[0]
                          setPhotoPreview((old) => {
                            if (old) URL.revokeObjectURL(old)
                            return ok && f ? URL.createObjectURL(f) : null
                          })
                        }}
                        className={fileClass}
                      />
                      <p className="mt-1 text-xs text-[#6b6157]">Recent colour photo, plain background, face clearly visible. JPG/PNG, max {PHOTO_MAX_MB} MB.</p>
                    </div>
                  </div>
                  <div className="flex h-[9rem] w-[7rem] items-center justify-center overflow-hidden rounded-md border border-dashed border-gold-metallic/50 bg-[#f9f2e7]/40 text-center text-[0.65rem] uppercase tracking-wider text-[#8a7a66] sm:mt-7">
                    {photoPreview ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={photoPreview} alt="Your photo preview" className="h-full w-full object-cover" />
                    ) : (
                      <span className="px-2">Photo preview<br />35 × 45 mm</span>
                    )}
                  </div>
                </div>
              </fieldset>

              {needsGuardian ? (
                <fieldset disabled={isSubmitting || !acceptedTerms} className="space-y-4 rounded-xl border border-amber-500/40 bg-amber-50 p-4">
                  <legend className="px-1 text-sm font-bold text-[#6e531d]">Parent / guardian consent (under 18)</legend>
                  <div>
                    <label htmlFor="guardianName" className={labelClass}>Parent / guardian name *</label>
                    <input id="guardianName" name="guardianName" required className={inputClass} />
                  </div>
                  <div>
                    <label htmlFor="guardianPhone" className={labelClass}>Parent / guardian phone *</label>
                    <input id="guardianPhone" name="guardianPhone" type="tel" required className={inputClass} />
                  </div>
                  <label className="flex items-start gap-3 text-sm text-[#2a241d]">
                    <input type="checkbox" name="guardianConsent" value="yes" required className="mt-1 accent-[#6e531d]" />
                    As parent/guardian, I consent to this membership and to participation in GCMA-approved activities.
                  </label>
                </fieldset>
              ) : null}

              <fieldset disabled={isSubmitting || !acceptedTerms} className={`space-y-3 ${acceptedTerms ? '' : 'opacity-50'}`}>
                <legend className={sectionTitle}>Member declaration</legend>
                <p className="text-sm text-[#4a4238] leading-relaxed">
                  I hereby apply for membership in GCMA – Together for Humanity. I understand that membership alone does
                  not grant me authority to conduct any charity or humanitarian activity on behalf of GCMA. I agree to
                  inform the GCMA authority and obtain prior written approval before undertaking any activity under the
                  organization&apos;s name. I undertake to follow all GCMA rules and regulations.
                </p>
                <input type="hidden" name="agreeRules" value={acceptedTerms ? 'yes' : ''} />
                <label className="flex items-start gap-3 text-sm text-[#2a241d]">
                  <input type="checkbox" name="agreeDeclaration" value="yes" required className="mt-1 accent-[#6e531d]" />
                  I accept the Member Declaration.
                </label>
                <div className="grid gap-4 sm:grid-cols-[1fr_auto] sm:items-start">
                  <div>
                    <label htmlFor="signature" className={labelClass}>Upload your signature *</label>
                    <input
                      id="signature"
                      name="signature"
                      type="file"
                      required
                      accept="image/jpeg,image/png,image/webp,image/heic,image/heif"
                      onChange={(e) => {
                        const ok = checkFile(e, SIGNATURE_MAX_MB)
                        const f = e.target.files?.[0]
                        setSignaturePreview((old) => {
                          if (old) URL.revokeObjectURL(old)
                          return ok && f ? URL.createObjectURL(f) : null
                        })
                      }}
                      className={fileClass}
                    />
                    <p className="mt-1 text-xs text-[#6b6157]">
                      Sign on plain white paper with a dark pen and upload a clear photo or scan. JPG/PNG, max {SIGNATURE_MAX_MB} MB.
                    </p>
                  </div>
                  <div className="flex h-[4.5rem] w-full items-center justify-center overflow-hidden rounded-md border border-dashed border-gold-metallic/50 bg-white text-center text-[0.65rem] uppercase tracking-wider text-[#8a7a66] sm:mt-7 sm:w-[12rem]">
                    {signaturePreview ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={signaturePreview} alt="Your signature preview" className="h-full w-full object-contain p-1" />
                    ) : (
                      <span className="px-2">Signature preview</span>
                    )}
                  </div>
                </div>
              </fieldset>

              {error ? (
                <p role="alert" className="rounded-lg border border-red-500/40 bg-red-500/10 py-3 text-center text-sm text-red-600">
                  {error}
                </p>
              ) : null}

              <button
                type="submit"
                disabled={isSubmitting || !acceptedTerms}
                className="btn-gold w-full px-6 py-3 text-base font-bold disabled:opacity-60"
              >
                {isSubmitting ? 'Submitting…' : 'Submit membership registration'}
              </button>
              <p className="text-center text-xs text-[#4a4238]">
                Together we serve. Together we care. Together we make a difference.
              </p>
            </form>
          </div>
        </div>
      </section>
    </main>
  )
}
