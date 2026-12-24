// app/your-name/page.tsx
// Apple and Google do not always pass on a name. Ask once, straight after
// sign-in, because it becomes the player's name in leagues.
export const dynamic = 'force-dynamic'

import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { NameForm } from '@/components/NameForm'
import { getUser } from '@/lib/fetchers'
import { safeRedirectPath } from '@/lib/redirect'

export const metadata: Metadata = { title: 'Your name', robots: { index: false } }

export default async function YourNamePage({ searchParams }: { searchParams: Promise<{ redirect?: string }> }) {
  const next = safeRedirectPath((await searchParams).redirect)
  if (!(await getUser())) redirect('/sign-in')
  return <NameForm redirect={next} />
}
