import { createRoot } from 'react-dom/client'
import { Badge } from '../../../../Badge/Badge'
import { Button } from '../../../../Button/Button'
import { Text } from '../../../../Text/Text'
import { Switcher } from '../../../../Switcher/Switcher'

function ContrastExamples() {
  return <div data-examples="">
    <Button variant="primary">Primary</Button>
    <Button variant="accent"><Text>Accent</Text></Button>
    <Button variant="accent" bordered>Bordered</Button>
    <Button variant="outline">Outline</Button>
    <Badge variant="fill" tone="positive">Positive</Badge>
    <Badge variant="outline" tone="accent">Status</Badge>
  </div>
}

createRoot(document.getElementById('root')!).render(
  <div className="uf-large">
    <section
      data-theme="light"
      style={{ background: 'var(--uf-color-bg)', padding: 16 }}
    >
      <Text>Light island</Text>
      <Button><Text>Light action</Text></Button>
      <Switcher label="Light setting" />
      <ContrastExamples />
      <section
        data-theme="dark"
        style={{ background: 'var(--uf-color-bg)', padding: 16 }}
      >
        <Text>Nested dark island</Text>
        <Button><Text>Dark action</Text></Button>
        <Switcher label="Dark setting" />
        <ContrastExamples />
      </section>
    </section>
  </div>,
)
