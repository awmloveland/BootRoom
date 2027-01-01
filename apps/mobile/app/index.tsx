// Where the app starts: the league last looked at, or the welcome for someone new.
import type { AppHome } from '@/lib/appTypes'
import { Redirect, router } from 'expo-router'
import { useEffect, useState } from 'react'
import { View } from 'react-native'
import { lastLeague } from '~/lib/lastLeague'
import { useApi } from '~/lib/useApi'
import { useAuth } from '~/providers/AuthProvider'
import { color, Pending } from '~/ui'
import { Start } from '~/ui/Start'
import { Welcome } from '~/ui/Welcome'

export default function Home() {
  const { loading, userId } = useAuth()
  const { data, error, reload } = useApi<AppHome>(userId ? '/api/app/home' : null)
  const [last, setLast] = useState<string | null | undefined>(undefined)
  useEffect(() => { lastLeague().then(setLast) }, [])

  if (userId && data && last !== undefined) {
    const league = data.leagues.find((l) => l.slug === last) ?? data.leagues[0]
    if (league) return <Redirect href={`/${league.slug}/overview`} />
    return <Start pending={data.pending} onAccount={() => router.push('/account')} />
  }
  if (userId && error) return <View style={{ flex: 1, justifyContent: 'center', backgroundColor: color.bg }}><Pending error={error} onRetry={reload} /></View>
  return <Welcome ready={!loading && !userId} />
}
