'use client'

type ServiceState = 'ok' | 'down' | 'missing' | 'local'

export type AdminNotifications = {
  database: ServiceState
  uploads: ServiceState
  incidents: { id: string; kind: 'database' | 'uploads'; detail: string; occurredAt: string }[]
  newSubmissions: { count: number; latestAt: string | null } | null
}

const PROBLEMS: Record<'database' | 'uploads', Partial<Record<ServiceState, string>>> = {
  database: {
    down: 'The database is not responding. Visitors cannot submit forms right now. Check that Postgres is running in Railway.',
    missing: 'No database is connected. Visitors cannot submit forms. DATABASE_URL is missing in the hosting settings.',
  },
  uploads: {
    down: 'File storage is not responding. Forms with file uploads may fail. Check the Blob store in Vercel.',
    missing: 'No file storage is connected. Forms with file uploads will fail. BLOB_READ_WRITE_TOKEN is missing in the hosting settings.',
  },
}

type Props = {
  data: AdminNotifications | null
  /** The last check could not reach the website at all. */
  unreachable: boolean
  onViewNew: () => void
  onResolve: (ids: string[]) => void
}

export default function NotificationBar({ data, unreachable, onViewNew, onResolve }: Props) {
  const problems = [
    unreachable ? 'This page cannot reach the website service. Check your internet connection; it will keep trying.' : '',
    data ? PROBLEMS.database[data.database] : '',
    data ? PROBLEMS.uploads[data.uploads] : '',
  ].filter(Boolean)
  const incidents = data?.incidents ?? []
  const newCount = data?.newSubmissions?.count ?? 0
  const hasTrouble = problems.length > 0 || incidents.length > 0

  if (!data && !unreachable) return null

  return (
    <section aria-label="Notifications" aria-live="polite" className="mb-6 space-y-3">
      {hasTrouble ? (
        <div className="rounded-xl border-2 border-red-700 bg-red-50 px-5 py-4">
          <p className="text-base font-bold text-red-800">Service interrupted</p>
          <ul className="mt-1 space-y-1 text-sm text-red-900">
            {problems.map((p) => (
              <li key={p} className="text-red-900">{p}</li>
            ))}
            {incidents.map((i) => (
              <li key={i.id} className="text-red-900">
                {new Date(i.occurredAt).toLocaleString()} — a visitor saw an error: {i.detail} (
                {i.kind === 'database' ? 'database problem' : 'file upload problem'})
              </li>
            ))}
          </ul>
          {incidents.length ? (
            <button
              type="button"
              onClick={() => onResolve(incidents.map((i) => i.id))}
              className="mt-3 rounded-lg border-2 border-red-700 px-4 py-1.5 text-sm font-semibold text-red-800 transition-colors hover:bg-red-100"
            >
              Mark errors as handled
            </button>
          ) : null}
        </div>
      ) : null}

      {newCount > 0 ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border-2 border-gold-metallic bg-[#f6e7c3] px-5 py-3">
          <p className="text-sm font-semibold text-[#35063e]">
            {newCount} new {newCount === 1 ? 'submission' : 'submissions'} waiting for staff
            {data?.newSubmissions?.latestAt ? (
              <span className="block text-xs font-normal text-[#35063e]">
                Latest: {new Date(data.newSubmissions.latestAt).toLocaleString()}
              </span>
            ) : null}
          </p>
          <button
            type="button"
            onClick={onViewNew}
            className="rounded-lg bg-[#35063e] px-4 py-2 text-sm font-semibold transition-opacity hover:opacity-90"
            style={{ color: '#ffffff' }}
          >
            View new
          </button>
        </div>
      ) : null}

      {!hasTrouble && newCount === 0 && data?.newSubmissions ? (
        <p className="rounded-xl border border-green-700/40 bg-green-50 px-5 py-3 text-sm font-medium text-green-900">
          All services are working. No new submissions waiting.
        </p>
      ) : null}
    </section>
  )
}
