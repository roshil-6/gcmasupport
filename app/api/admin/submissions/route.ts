import { NextRequest, NextResponse } from 'next/server'
import {
  getSubmissions,
  updateSubmissionStatus,
  deleteSubmission,
  SubmissionType,
  isSubmissionType,
} from '@/lib/submissions'
import { isAdminRequest } from '@/lib/admin-auth'


export async function GET(request: NextRequest) {
  if (!(await isAdminRequest())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const { searchParams } = new URL(request.url)
    const raw = searchParams.get('type')
    if (raw !== null && raw !== '' && !isSubmissionType(raw)) {
      return NextResponse.json(
        { error: 'Invalid submission type', submissions: [] },
        { status: 400 }
      )
    }
    const type: SubmissionType | undefined =
      raw && isSubmissionType(raw) ? raw : undefined

    const { submissions, storageBackend } = await getSubmissions(type)
    return NextResponse.json({ submissions, storageBackend })
  } catch (error) {
    console.error('Error fetching submissions:', error)
    return NextResponse.json(
      { error: 'Failed to fetch submissions' },
      { status: 500 }
    )
  }
}

export async function PATCH(request: NextRequest) {
  if (!(await isAdminRequest())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const body = await request.json()
    const { type, id, status } = body

    if (!type || !id || !status) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      )
    }

    if (!isSubmissionType(type)) {
      return NextResponse.json({ error: 'Invalid submission type' }, { status: 400 })
    }
    if (!['pending', 'reviewed', 'resolved'].includes(status) || typeof id !== 'string') {
      return NextResponse.json({ error: 'Invalid status' }, { status: 400 })
    }

    const success = await updateSubmissionStatus(type, id, status)
    
    if (success) {
      return NextResponse.json({ success: true })
    } else {
      return NextResponse.json(
        { error: 'Submission not found' },
        { status: 404 }
      )
    }
  } catch (error) {
    console.error('Error updating submission:', error)
    return NextResponse.json(
      { error: 'Failed to update submission' },
      { status: 500 }
    )
  }
}

export async function DELETE(request: NextRequest) {
  if (!(await isAdminRequest())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const { searchParams } = new URL(request.url)
    const type = searchParams.get('type') as SubmissionType
    const id = searchParams.get('id')

    if (!type || !id) {
      return NextResponse.json(
        { error: 'Missing required parameters' },
        { status: 400 }
      )
    }

    if (!isSubmissionType(type)) {
      return NextResponse.json({ error: 'Invalid submission type' }, { status: 400 })
    }

    const success = await deleteSubmission(type, id)
    
    if (success) {
      return NextResponse.json({ success: true })
    } else {
      return NextResponse.json(
        { error: 'Submission not found' },
        { status: 404 }
      )
    }
  } catch (error) {
    console.error('Error deleting submission:', error)
    return NextResponse.json(
      { error: 'Failed to delete submission' },
      { status: 500 }
    )
  }
}
