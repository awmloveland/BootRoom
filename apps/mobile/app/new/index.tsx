// Start a league: the basics, then players, then any past results. Each step is
// saved on the server as it goes, so nothing is lost if the app closes.
import { LEAGUE_BIO_MAX, LEAGUE_LOCATION_MAX, LEAGUE_NAME_MAX, HH_MM } from '@/lib/leagueDetails'
import { slugCode } from '@/lib/utils'
import { router } from 'expo-router'
import { useState } from 'react'
import { api, saveFailed } from '~/lib/api'
import { useAuth } from '~/providers/AuthProvider'
import { Button, Field, Notice, T } from '~/ui'
import { Page } from '~/ui/Page'
import { DayTimeFields } from '~/ui/DayTimeFields'

export default function NewLeague() {
  const { userId } = useAuth()
  const [name, setName] = useState('')
  const [location, setLocation] = useState('')
  const [day, setDay] = useState('')
  const [time, setTime] = useState('')
  const [bio, setBio] = useState('')
  // Sent with every attempt, so a retry after a lost reply does not make a second league.
  const [code] = useState(slugCode)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  if (!userId) {
    return (
      <Page title="Start a league" back>
        <T tone="muted">You need an account to run a league. It takes a minute.</T>
        <Button title="Create an account" onPress={() => router.push('/sign-in?new=1')} />
        <Button kind="outline" title="I already have an account" onPress={() => router.push('/sign-in')} />
      </Page>
    )
  }

  async function create() {
    setBusy(true)
    setError(null)
    try {
      const { slug } = await api<{ slug: string }>('/api/games', 'POST', {
        name: name.trim(), location: location.trim() || null, day, kickoff_time: time, bio: bio.trim() || null, code,
      })
      router.replace(`/new/players?slug=${slug}`)
    } catch (err) {
      const problem = saveFailed(err)
      setError(problem === 'slug_taken' ? 'That league address is taken. Try a different name.' : problem)
      setBusy(false)
    }
  }

  return (
    <Page title="Start a league" back>
      <Field label="League name" value={name} onChangeText={setName} maxLength={LEAGUE_NAME_MAX} />
      <Field label="Where do you play?" value={location} onChangeText={setLocation} maxLength={LEAGUE_LOCATION_MAX} />
      <DayTimeFields day={day} onDay={setDay} time={time} onTime={setTime} />
      <Field label="About (optional)" value={bio} onChangeText={setBio} maxLength={LEAGUE_BIO_MAX} multiline />
      <Button title="Create league" busy={busy} disabled={!name.trim() || !day || !HH_MM.test(time)} onPress={create} />
      <Notice tone="redLight">{error}</Notice>
    </Page>
  )
}
