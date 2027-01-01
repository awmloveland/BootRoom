import { openHome } from '~/lib/lastLeague'
import { T } from '~/ui'
import { NameForm } from '~/ui/NameForm'
import { Page } from '~/ui/Page'

export default function YourName() {
  return (
    <Page title="What’s your name?" back>
      <T size={15} tone="muted">Use the name your teammates know you by.</T>
      <NameForm fresh title="Continue" onSaved={openHome} />
    </Page>
  )
}
