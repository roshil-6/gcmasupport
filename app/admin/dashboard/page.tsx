'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import {
  SUBMISSION_TYPES,
  SUBMISSION_TYPE_LABELS,
  getSubmissionTypeLabel,
} from '@/lib/submission-types'
import {
  formatSubmissionValueForAdmin,
  getSubmissionContact,
  getSubmissionFieldLabel,
  getSubmissionPersonName,
  orderedSubmissionDataEntries,
} from '@/lib/submission-display'
import FilePreview from '@/components/admin/FilePreview'
import NotificationBar, { type AdminNotifications } from '@/components/admin/NotificationBar'
import { adminFileHref, isStoredFileValue } from '@/lib/upload-file-value'

interface Submission {
  id: string
  type: string
  data: Record<string, any>
  submittedAt: string
  status?: 'pending' | 'reviewed' | 'resolved'
}

/** "New" until a staff member marks it reviewed or resolved. */
const isNew = (s: Submission) => (s.status || 'pending') === 'pending'

const NOTIFICATIONS_EVERY_MS = 60_000

function NewTag() {
  return (
    <span className="ml-2 inline-block rounded-full bg-red-700 px-2 py-0.5 align-middle text-[11px] font-bold uppercase tracking-wide" style={{ color: '#ffffff' }}>
      New
    </span>
  )
}

export default function AdminDashboard() {
  const [submissions, setSubmissions] = useState<Submission[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [selectedType, setSelectedType] = useState<string>('all')
  const [error, setError] = useState('')
  /** `type:id` of the opened submission; null shows the list of people. */
  const [openKey, setOpenKey] = useState<string | null>(null)
  /** Show only submissions that staff have not attended to. */
  const [onlyNew, setOnlyNew] = useState(false)
  const [notifications, setNotifications] = useState<AdminNotifications | null>(null)
  const [unreachable, setUnreachable] = useState(false)
  const router = useRouter()

  const loadSubmissions = useCallback(
    async (signal?: AbortSignal, quiet = false) => {
      // Quiet: refresh in the background and keep the current list on failure.
      if (!quiet) {
        setIsLoading(true)
        setError('')
      }
      try {
        const url =
          selectedType === 'all'
            ? '/api/admin/submissions'
            : `/api/admin/submissions?type=${encodeURIComponent(selectedType)}`

        const response = await fetch(url, signal ? { signal } : undefined)

        if (response.status === 401) {
          if (!signal?.aborted) router.push('/admin/login')
          return
        }

        const data = await response.json()
        if (signal?.aborted) return

        if (quiet && !(response.ok && data.submissions)) return

        if (!response.ok) {
          setSubmissions([])
          setError(data.error || 'Failed to load submissions')
          return
        }

        if (data.submissions) {
          setSubmissions(data.submissions)
        } else {
          setSubmissions([])
          setError(data.error || 'Failed to load submissions')
        }
      } catch (err: unknown) {
        if (
          signal?.aborted ||
          (err instanceof DOMException && err.name === 'AbortError')
        ) {
          return
        }
        if (quiet) return
        setSubmissions([])
        setError('Failed to load submissions')
      } finally {
        if (!signal?.aborted && !quiet) {
          setIsLoading(false)
        }
      }
    },
    [selectedType, router]
  )

  useEffect(() => {
    const ac = new AbortController()
    loadSubmissions(ac.signal)
    return () => ac.abort()
  }, [loadSubmissions])

  const loadRef = useRef(loadSubmissions)
  useEffect(() => {
    loadRef.current = loadSubmissions
  }, [loadSubmissions])

  const lastSeenNew = useRef<string | null>(null)
  const refreshNotifications = useCallback(async () => {
    try {
      const response = await fetch('/api/admin/notifications', { cache: 'no-store' })
      if (response.status === 401) {
        router.push('/admin/login')
        return
      }
      if (!response.ok) throw new Error('Notifications failed')
      const data: AdminNotifications = await response.json()
      setNotifications(data)
      setUnreachable(false)
      if (data.newSubmissions) {
        const seen = `${data.newSubmissions.count}|${data.newSubmissions.latestAt}`
        // Something arrived (or a colleague attended one): update the list too.
        if (lastSeenNew.current !== null && lastSeenNew.current !== seen) loadRef.current(undefined, true)
        lastSeenNew.current = seen
      }
    } catch {
      setUnreachable(true)
    }
  }, [router])

  useEffect(() => {
    const refreshIfVisible = () => {
      if (!document.hidden) refreshNotifications()
    }
    refreshNotifications()
    const timer = setInterval(refreshIfVisible, NOTIFICATIONS_EVERY_MS)
    document.addEventListener('visibilitychange', refreshIfVisible)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', refreshIfVisible)
    }
  }, [refreshNotifications])

  const resolveIncidents = async (ids: string[]) => {
    try {
      await fetch('/api/admin/notifications', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids }),
      })
    } finally {
      await refreshNotifications()
    }
  }

  const handleLogout = async () => {
    await fetch('/api/admin/login', { method: 'DELETE' })
    router.push('/admin/login')
  }

  const updateStatus = async (type: string, id: string, status: string) => {
    try {
      const response = await fetch('/api/admin/submissions', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ type, id, status }),
      })

      if (response.ok) {
        await Promise.all([loadSubmissions(undefined, true), refreshNotifications()])
      }
    } catch (error) {
      console.error('Error updating status:', error)
    }
  }

  const deleteSubmission = async (type: string, id: string) => {
    if (!confirm('Are you sure you want to delete this submission?')) {
      return
    }

    try {
      const response = await fetch(
        `/api/admin/submissions?type=${encodeURIComponent(type)}&id=${encodeURIComponent(id)}`,
        { method: 'DELETE' }
      )

      if (response.ok) {
        await Promise.all([loadSubmissions(undefined, true), refreshNotifications()])
      }
    } catch (error) {
      console.error('Error deleting submission:', error)
    }
  }

  const submissionKey = (s: Submission) => `${s.type}:${s.id}`
  const openSubmission = submissions.find((s) => submissionKey(s) === openKey)

  const visibleSubmissions = onlyNew ? submissions.filter(isNew) : submissions

  const selectType = (type: string) => {
    setOnlyNew(false)
    setSelectedType(type)
    setOpenKey(null)
  }

  const viewNew = () => {
    selectType('all')
    setOnlyNew(true)
  }

  const formatType = (type: string) => getSubmissionTypeLabel(type)

  const getStatusColor = (status?: string) => {
    switch (status) {
      case 'resolved':
        return 'bg-green-100 text-green-700 border-green-300'
      case 'reviewed':
        return 'bg-blue-100 text-blue-700 border-blue-300'
      default:
        return 'bg-yellow-100 text-yellow-700 border-yellow-300'
    }
  }

  return (
    <div className="min-h-screen bg-[#f9f6ef] py-8 px-4">
      {/* Back to Home Link */}
      <div className="max-w-7xl mx-auto mb-4">
        <Link 
          href="/" 
          className="text-sm text-[#35063e] hover:text-gold-metallic transition-colors inline-block"
        >
          ← back to home
        </Link>
      </div>
      
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-6 rounded-2xl border border-[#35063e]/20 bg-white p-6 shadow-md">
          <div className="flex justify-between items-center flex-wrap gap-4">
            <div>
              <h1 className="text-3xl font-bold text-gold-metallic mb-2">
                Admin Dashboard
              </h1>
              <p className="text-[#35063e]/70">
                View and manage form submissions
              </p>
            </div>
            <button
              onClick={handleLogout}
              className="px-4 py-2 border-2 border-gold-metallic text-gold-metallic rounded-lg hover:bg-gold-metallic hover:text-black transition-colors font-semibold"
            >
              Logout
            </button>
          </div>
        </div>

        <NotificationBar
          data={notifications}
          unreachable={unreachable}
          onViewNew={viewNew}
          onResolve={resolveIncidents}
        />

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[min(280px,100%)_1fr]">
          {/* Sidebar — all submission types (matches site forms) */}
          <div className="h-fit overflow-hidden rounded-xl border-2 border-[#35063e] shadow-md lg:sticky lg:top-6">
            <div className="bg-[#2563eb] px-4 py-3 text-center text-sm font-bold uppercase tracking-wide text-white">
              All Submissions
            </div>
            <ul className="max-h-[70vh] divide-y divide-[#35063e]/15 overflow-y-auto bg-[#f9f6ef] lg:max-h-[calc(100vh-8rem)]">
              <li>
                <button
                  type="button"
                  onClick={() => selectType('all')}
                  className={`w-full px-4 py-3 text-left text-sm font-semibold transition-colors ${
                    selectedType === 'all'
                      ? 'bg-gold-metallic/25 text-[#35063e]'
                      : 'text-[#35063e] hover:bg-white/80'
                  }`}
                >
                  All types
                </button>
              </li>
              {SUBMISSION_TYPES.map((type) => (
                <li key={type}>
                  <button
                    type="button"
                    onClick={() => selectType(type)}
                    className={`w-full px-4 py-3 text-left text-sm font-semibold leading-snug transition-colors ${
                      selectedType === type
                        ? 'bg-gold-metallic/25 text-[#35063e]'
                        : 'text-[#35063e] hover:bg-white/80'
                    }`}
                  >
                    {SUBMISSION_TYPE_LABELS[type]}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div className="min-w-0">
            <div className="mb-4 lg:hidden">
              <label className="mb-2 block text-sm font-medium text-gold-metallic">Filter by type</label>
              <select
                value={selectedType}
                onChange={(e) => selectType(e.target.value)}
                className="w-full px-4 py-3 bg-[#f3efe6] border border-[#35063e]/25 rounded-lg text-[#35063e] cursor-pointer appearance-none focus:outline-none focus:ring-2 focus:ring-gold-metallic focus:border-transparent transition-all"
              >
                <option value="all">All types</option>
                {SUBMISSION_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {SUBMISSION_TYPE_LABELS[type]}
                  </option>
                ))}
              </select>
            </div>

            {/* Submissions List */}
        {isLoading ? (
          <div className="rounded-2xl border border-[#35063e]/20 bg-white p-12 text-center shadow-md">
            <p className="font-medium text-[#35063e]">Loading submissions...</p>
          </div>
        ) : error ? (
          <div className="rounded-2xl border border-[#35063e]/20 bg-white p-12 text-center shadow-md">
            <p className="text-red-700">{error}</p>
          </div>
        ) : visibleSubmissions.length === 0 && !openSubmission ? (
          <div className="rounded-2xl border border-[#35063e]/20 bg-white p-12 text-center shadow-md">
            <p className="text-[#35063e]/80">{onlyNew ? 'No new submissions waiting' : 'No submissions found'}</p>
          </div>
        ) : !openSubmission ? (
          <div className="overflow-hidden rounded-2xl border border-[#35063e]/25 bg-white shadow-md">
            <p className="border-b border-[#35063e]/15 bg-[#f8f5ef] px-5 py-3 text-sm font-semibold text-[#35063e]">
              {visibleSubmissions.length} {onlyNew ? 'new ' : ''}
              {visibleSubmissions.length === 1 ? 'submission' : 'submissions'} — click a name to open it
              {onlyNew ? (
                <button type="button" onClick={() => setOnlyNew(false)} className="ml-3 text-sm font-semibold text-blue-800 underline">
                  Show all
                </button>
              ) : null}
            </p>
            <ul className="divide-y divide-[#35063e]/10">
              {visibleSubmissions.map((submission) => (
                <li key={submissionKey(submission)}>
                  <button
                    type="button"
                    onClick={() => setOpenKey(submissionKey(submission))}
                    className="flex w-full flex-wrap items-center justify-between gap-x-4 gap-y-2 px-5 py-4 text-left transition-colors hover:bg-gold-metallic/15"
                  >
                    <span className="min-w-0">
                      <span className="block break-words text-base font-bold text-[#35063e]">
                        {getSubmissionPersonName(submission.data)}
                        {isNew(submission) ? <NewTag /> : null}
                      </span>
                      <span className="block break-words text-sm text-[#35063e]/75">
                        {[
                          selectedType === 'all' ? formatType(submission.type) : '',
                          getSubmissionContact(submission.data),
                        ]
                          .filter(Boolean)
                          .join(' · ')}
                      </span>
                    </span>
                    <span className="flex items-center gap-3">
                      <span className="text-sm text-[#35063e]/75">
                        {new Date(submission.submittedAt).toLocaleString()}
                      </span>
                      <span
                        className={`rounded-full border px-3 py-1 text-xs font-semibold ${getStatusColor(
                          submission.status
                        )}`}
                      >
                        {submission.status || 'pending'}
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <div className="space-y-4">
            <button
              type="button"
              onClick={() => setOpenKey(null)}
              className="rounded-lg border-2 border-[#35063e]/40 bg-white px-4 py-2 text-sm font-semibold text-[#35063e] transition-colors hover:border-gold-metallic hover:bg-gold-metallic/15"
            >
              ← Back to list
            </button>
            {[openSubmission].map((submission) => (
              <div
                key={submissionKey(submission)}
                className="rounded-2xl border border-[#35063e]/25 bg-white p-6 shadow-md transition-colors hover:border-[#35063e]/40"
              >
                <div className="mb-5 flex flex-wrap items-start justify-between gap-4">
                  <div className="min-w-0 flex-1">
                    <div className="mb-2 flex flex-wrap items-center gap-3">
                      <h3 className="font-display text-xl font-bold text-[#35063e]">
                        {getSubmissionPersonName(submission.data)}
                        {isNew(submission) ? <NewTag /> : null}
                      </h3>
                      <span
                        className={`rounded-full border px-3 py-1 text-xs font-semibold ${getStatusColor(
                          submission.status
                        )}`}
                      >
                        {submission.status || 'pending'}
                      </span>
                    </div>
                    <p className="text-sm font-semibold text-[#35063e]">{formatType(submission.type)}</p>
                    <p className="text-sm font-medium text-[#35063e]/85">
                      Submitted:{' '}
                      <span className="text-[#1a1a1a]">
                        {new Date(submission.submittedAt).toLocaleString()}
                      </span>
                    </p>
                  </div>
                  <div className="flex shrink-0 flex-wrap gap-2">
                    {isNew(submission) ? (
                      <button
                        type="button"
                        onClick={() => updateStatus(submission.type, submission.id, 'reviewed')}
                        className="rounded-lg bg-[#35063e] px-4 py-2 text-sm font-semibold transition-opacity hover:opacity-90"
                        style={{ color: '#ffffff' }}
                      >
                        Mark as attended
                      </button>
                    ) : null}
                    <select
                      value={submission.status || 'pending'}
                      onChange={(e) =>
                        updateStatus(submission.type, submission.id, e.target.value)
                      }
                      className="cursor-pointer rounded-lg border border-[#35063e]/30 bg-[#f8f5ef] px-3 py-2 text-sm font-medium text-[#35063e] focus:border-gold-metallic focus:outline-none focus:ring-2 focus:ring-gold-metallic/40"
                    >
                      <option value="pending">Pending</option>
                      <option value="reviewed">Reviewed</option>
                      <option value="resolved">Resolved</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => deleteSubmission(submission.type, submission.id)}
                      className="rounded-lg border-2 border-[#35063e]/40 px-4 py-2 text-sm font-semibold text-[#35063e] transition-colors hover:border-gold-metallic hover:bg-gold-metallic/15"
                    >
                      Delete
                    </button>
                  </div>
                </div>

                <div className="rounded-xl border border-[#35063e]/15 bg-[#f8f5ef] p-5">
                  <div className="grid grid-cols-1 gap-x-10 gap-y-5 sm:grid-cols-2">
                    {orderedSubmissionDataEntries(submission.data).map(([key, value]) => (
                      <div
                        key={key}
                        className="flex flex-col gap-1.5 border-b border-[#35063e]/10 pb-4 last:border-b-0 sm:border-b-0 sm:pb-0"
                      >
                        <p className="text-[11px] font-bold uppercase tracking-wide text-[#35063e]">
                          {getSubmissionFieldLabel(key)}
                        </p>
                        {isStoredFileValue(value) ? (
                          <div className="flex flex-col gap-2">
                            <FilePreview file={value} />
                            <a
                              href={adminFileHref(value)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-base font-semibold text-blue-800 underline decoration-blue-800/60 break-all hover:text-blue-950"
                            >
                              Open {value.filename}
                            </a>
                            <p className="text-sm leading-relaxed text-[#1a1a1a] break-words whitespace-pre-wrap font-mono">
                              {formatSubmissionValueForAdmin(value)}
                            </p>
                          </div>
                        ) : (
                          <p className="text-base leading-relaxed text-[#1a1a1a] break-words whitespace-pre-wrap font-mono text-sm">
                            {formatSubmissionValueForAdmin(value)}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
          </div>
        </div>
      </div>
    </div>
  )
}
