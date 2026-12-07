/**
 * Real reports from Indian media on migration fraud and safe migration, shown in the
 * running news strip. These are about the issues GCMA works on, not about GCMA itself.
 * Add GCMA's own press coverage here when it exists (newest first).
 */
export type NewsItem = { outlet: string; title: string; url: string; date?: string }

/** Outlet logo: the site's own icon, fetched through Google's favicon service. */
export function outletLogo(url: string): string {
  return 'https://www.google.com/s2/favicons?sz=64&domain=' + new URL(url).hostname
}

export const NEWS_ITEMS: NewsItem[] = [
  {
    outlet: 'Onmanorama',
    title: 'Behind an alleged overseas job fraud: buyers of “European dreams” never boarded a flight',
    url: 'https://www.onmanorama.com/news/kerala/2026/09/28/she-sold-european-dreams-buyers-never-boarded-flight-behind-parvathy-shaji-s-alleged-overseas-job-fraud.html',
    date: 'Sep 2026',
  },
  {
    outlet: 'Kerala Kaumudi',
    title: 'Three more Malayali job-fraud victims forced into cybercrime in the Golden Triangle brought back',
    url: 'https://keralakaumudi.com/en/kerala/general/we-had-to-do-cybercrimes-in-golden-triangle-region-three-more-malayalis-who-were-victims-of-job-fraud-brought-back-1497193',
    date: 'Jul 2026',
  },
  {
    outlet: 'Onmanorama',
    title: 'Pathanamthitta man accused of overseas job scam arrested in Mumbai',
    url: 'https://www.onmanorama.com/news/kerala/2026/06/23/overseas-job-scam-arrested-mumbai.html',
    date: 'Jun 2026',
  },
  {
    outlet: 'Outlook Money',
    title: 'Seven migrant workers promised jobs in Canada held captive in Kochi, rescued',
    url: 'https://www.outlookmoney.com/personal-finance/job-fraud-seven-migrant-workers-promised-jobs-in-canada-held-captive-in-kochi-rescued',
  },
  {
    outlet: 'Deccan Herald',
    title: 'Ernakulam offers classes on safe migration and how to spot fake agencies',
    url: 'https://www.deccanherald.com/india/kerala/keralas-ernakulam-offers-classes-on-safe-migration-how-to-spot-fake-agencies-amid-rise-in-illegal-immigration-report-3445155',
  },
  {
    outlet: 'The South First',
    title: 'NORKA to strengthen pre-departure orientation as job frauds rise',
    url: 'https://thesouthfirst.com/keralam/norka-to-strengthen-pre-departure-orientation-in-wake-of-rising-job-frauds/',
  },
  {
    outlet: 'Deccan Herald',
    title: 'Kerala forms task force to combat illegal recruitment and visa fraud',
    url: 'https://www.deccanherald.com/india/kerala/kerala-government-forms-task-force-to-combat-illegal-recruitment-and-visa-fraud-3238440',
  },
  {
    outlet: 'Kerala Kaumudi',
    title: 'NORKA warns against job scams on visitor visas',
    url: 'https://keralakaumudi.com/en/world/gulf/norka-warns-against-job-scams-on-visitor-visas-legal-risks-for-overseas-job-seekers-1396147',
  },
  {
    outlet: 'ThePrint',
    title: 'NORKA Roots to launch a student migration portal',
    url: 'https://theprint.in/india/norka-roots-to-launch-student-migration-portal-in-coming-fy/2538981',
  },
]
