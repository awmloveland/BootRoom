import { Redirect, useLocalSearchParams } from 'expo-router'

export default function LeagueIndex() {
  const { slug } = useLocalSearchParams<{ slug: string }>()
  return <Redirect href={`/${slug}/overview`} />
}
