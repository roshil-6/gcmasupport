import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Volunteer Membership | GCMA – Together for Humanity',
  description:
    'Join GCMA – Together for Humanity. Doctors, nurses, healthcare workers, professionals and students can register as volunteer members.',
  alternates: { canonical: '/volunteer' },
}

export default function VolunteerLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>
}
