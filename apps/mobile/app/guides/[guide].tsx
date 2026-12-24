import { GUIDES } from '@/components/guides/guides'
import { useLocalSearchParams } from 'expo-router'
import { H, Screen, T } from '~/ui'

export default function GuidePage() {
  const { guide: slug } = useLocalSearchParams<{ guide: string }>()
  const guide = GUIDES.find((g) => g.slug === slug)
  if (!guide) return <Screen><T>That guide does not exist.</T></Screen>
  return (
    <Screen>
      <T weight="heading" tone="text" size={26}>{guide.title}</T>
      <T tone="muted" size={16}>{guide.intro}</T>
      {guide.sections.map((s) => (
        <Section key={s.title} title={s.title}>{s.body}</Section>
      ))}
    </Screen>
  )
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <>
      <H>{title}</H>
      {children}
    </>
  )
}
