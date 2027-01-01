import { GUIDES } from '@/components/guides/guides'
import { useLocalSearchParams } from 'expo-router'
import { H, T } from '~/ui'
import { Page } from '~/ui/Page'

export default function GuidePage() {
  const { guide: slug } = useLocalSearchParams<{ guide: string }>()
  const guide = GUIDES.find((g) => g.slug === slug)
  if (!guide) return <Page title="Guide" back><T>That guide does not exist.</T></Page>
  return (
    <Page title={guide.title} back>
      <T tone="muted" size={16}>{guide.intro}</T>
      {guide.sections.map((s) => (
        <Section key={s.title} title={s.title}>{s.body}</Section>
      ))}
    </Page>
  )
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <>
      <H size={20} style={{ marginTop: 10 }}>{title}</H>
      {children}
    </>
  )
}
