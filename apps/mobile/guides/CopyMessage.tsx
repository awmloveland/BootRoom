import { Button, Card, T } from '~/ui'
import { send } from '~/ui/share'

export const CopyMessage = ({ title, text }: { title: string; text: string }) => (
  <Card>
    <T weight="bold" tone="text">{title}</T>
    <T>{text}</T>
    <Button small kind="outline" title="Share message" onPress={() => send(text)} />
  </Card>
)
