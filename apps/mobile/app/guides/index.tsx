import { GUIDES } from '@/components/guides/guides'
import { router } from 'expo-router'
import { Card, Label, T } from '~/ui'
import { Page } from '~/ui/Page'

export default function Guides() {
  return (
    <Page title="Guides" back>
      {GUIDES.map((g) => (
        <Card key={g.slug} label={g.title} onPress={() => router.push(`/guides/${g.slug}`)}>
          <Label tone="sky">{g.topic}</Label>
          <T weight="bold" tone="text" size={16}>{g.title}</T>
          <T tone="muted">{g.summary}</T>
        </Card>
      ))}
    </Page>
  )
}
