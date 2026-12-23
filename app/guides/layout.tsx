import { LandingFooter } from '@/components/landing/LandingFooter'
import { LandingHeader } from '@/components/landing/LandingHeader'
import { getUser } from '@/lib/fetchers'

/** Signed-out visitors get the marketing header and footer; members keep the app's own header. */
export default async function GuidesLayout({ children }: { children: React.ReactNode }) {
  const user = await getUser()
  if (user) return children
  return (
    <>
      <LandingHeader page="guides" />
      {children}
      <LandingFooter />
    </>
  )
}
