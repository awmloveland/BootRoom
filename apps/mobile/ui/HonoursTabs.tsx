// Seasons and Records share one place in the bar at the bottom, and these tabs move between them.
import { router } from 'expo-router'
import { useLeague } from '~/providers/LeagueProvider'
import { Tabs } from '~/ui'

export function HonoursTabs({ value }: { value: 'honours' | 'records' }) {
  const { view } = useLeague()
  return (
    <Tabs options={[{ value: 'honours', label: 'Seasons' }, { value: 'records', label: 'Records' }]} value={value}
      onChange={(to) => { if (view && to !== value) router.navigate(`/${view.league.slug}/${to}`) }} />
  )
}
