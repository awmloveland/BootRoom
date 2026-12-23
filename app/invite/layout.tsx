import type { Metadata } from 'next'

// The tab title for /invite; page.tsx adds the preview tags for live invites.
// Invites are personal links, so they stay out of search results.
export const metadata: Metadata = {
  title: 'League invite',
  robots: { index: false },
}

export default function InviteLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>
}
