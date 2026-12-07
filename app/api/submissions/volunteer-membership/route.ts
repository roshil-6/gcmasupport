import { NextRequest, NextResponse } from 'next/server'
import { saveSubmission } from '@/lib/submissions'
import { responseFromSubmissionSaveError } from '@/lib/submission-api-errors'
import { formDataToSubmissionData } from '@/lib/form-data-submission'
import { parseClientUploadedBlobRef } from '@/lib/validate-submission-blob-ref'

const REQUIRED = ['fullName', 'dateOfBirth', 'gender', 'mobile', 'address', 'category', 'qualification', 'institution', 'idProofType'] as const
/** Upload fields: a File (local/dev) or a client-side Blob upload reference (production). */
const FILES = { idProof: 'ID proof', photo: 'passport-size photo', signature: 'signature' } as const
const MAX_MB = { idProof: 10, photo: 5, signature: 5 } as const
/** Uploads that must be an image (the ID proof may also be a PDF). */
const IMAGE_ONLY = new Set<string>(['photo', 'signature'])
const MINOR_CATEGORIES = ['Student (14 - 21 Years)', 'Student (10 - 13 Years)']

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData()
    const data: Record<string, any> = {}
    formData.forEach((value, key) => {
      if (typeof value === 'string') data[key] = value.trim()
    })

    // Check uploads before anything is stored.
    for (const [key, label] of Object.entries(FILES) as [keyof typeof FILES, string][]) {
      const v = formData.get(key)
      const size =
        v instanceof File ? v.size : typeof v === 'string' ? parseClientUploadedBlobRef(v)?.size ?? 0 : 0
      if (!size) {
        return NextResponse.json({ success: false, message: `Please upload your ${label}.` }, { status: 400 })
      }
      if (size > MAX_MB[key] * 1024 * 1024) {
        return NextResponse.json(
          { success: false, message: `Your ${label} is larger than ${MAX_MB[key]} MB.` },
          { status: 400 }
        )
      }
      const type = v instanceof File ? v.type : parseClientUploadedBlobRef(v as string)?.contentType ?? ''
      const okType = IMAGE_ONLY.has(key) ? type.startsWith('image/') : type.startsWith('image/') || type === 'application/pdf'
      if (type && !okType) {
        return NextResponse.json(
          { success: false, message: `Your ${label} must be ${IMAGE_ONLY.has(key) ? 'an image' : 'an image or PDF'}.` },
          { status: 400 }
        )
      }
    }

    const missing = REQUIRED.filter((k) => !data[k])
    if (missing.length) {
      return NextResponse.json(
        { success: false, message: `Please fill in: ${missing.join(', ')}` },
        { status: 400 }
      )
    }
    if (data.agreeRules !== 'yes' || data.agreeDeclaration !== 'yes') {
      return NextResponse.json(
        { success: false, message: 'Please accept the rules and the member declaration.' },
        { status: 400 }
      )
    }

    const dob = new Date(data.dateOfBirth)
    const age = Number.isNaN(dob.getTime())
      ? null
      : Math.floor((Date.now() - dob.getTime()) / (365.25 * 24 * 3600 * 1000))
    const needsGuardian = age !== null ? age < 18 : MINOR_CATEGORIES.includes(data.category)
    if (needsGuardian && (!data.guardianName || data.guardianConsent !== 'yes')) {
      return NextResponse.json(
        { success: false, message: 'Applicants under 18 need a parent/guardian name and consent.' },
        { status: 400 }
      )
    }

    const stored = await formDataToSubmissionData(formData, 'volunteer-membership')
    Object.assign(data, { idProof: stored.idProof, photo: stored.photo, signature: stored.signature })
    data.age = age
    data.declarationAcceptedAt = new Date().toISOString()

    const submission = await saveSubmission('volunteer-membership', data)
    return NextResponse.json({
      success: true,
      message: 'Membership registration submitted successfully',
      id: submission.id,
    })
  } catch (error) {
    return responseFromSubmissionSaveError(error, 'Failed to submit membership registration')
  }
}
