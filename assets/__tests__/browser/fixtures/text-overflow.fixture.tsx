import React, { StrictMode, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { Button, Select, Tabs, Text, Tile } from '../../../../index'

const title = 'A complete conversation title and its project location that extends beyond the available caption width'
function Fixture() {
  const [width, setWidth] = useState(220), [text, setText] = useState(title)
  Object.assign(window, { setOverflowWidth: setWidth, setOverflowText: setText })
  return <main style={{ padding: 20, width }}>
    <Text id="static" as="div" truncate fullWidth icon="folder">{text}</Text>
    <Text id="moving" as="div" truncate fullWidth revealOnHover tabIndex={0}
      style={{ '--uf-text-overflow-speed': '500' } as React.CSSProperties}>{title}</Text>
    <Text id="ellipsis" as="div" truncate fullWidth overflowIndicator="ellipsis">{title}</Text>
    <Text id="fitting" as="div" truncate fullWidth>Short</Text>
    <Tile id="tile" data-overflow-tile="" icon="folder" onClick={() => Reflect.set(window, 'overflowClicked', true)}
      actions={<Button icon="close" iconOnly aria-label="Close entity" onClick={() => Reflect.set(window, 'overflowClosed', true)} />}>{title}</Tile>
    <Button id="button" fullWidth icon="folder">{title}</Button>
    <Select items={[{value:'long',label:title}]} value="long" aria-label="Overflow selector" />
    <Tabs items={[{value:'long',label:title,icon:'folder',panelId:'overflow-panel'}]} value="long" renderPanels={false} aria-label="Overflow tabs" />
    <div id="overflow-panel" hidden />
    <Tile id="composed" data-overflow-composed="" icon="folder" onClick={() => {}}><Text truncate inset="none" membrane={false}>{title}</Text></Tile>
    <Tile data-overflow-date-row="" icon="folder" meta={<Text as="span" variant="muted">9 d</Text>}>{title}</Tile>
    <Tile data-depth="zero" indent={0} icon="folder">{title}</Tile>
    <Tile data-depth="plain" indent={1} icon="folder">{title}</Tile>
    <Tile data-depth="composed" indent={3} icon="folder">
      <Text truncate inset="none" membrane={false} revealOnHover>{title}</Text>
    </Tile>
    <Button data-depth="button" indent={2} fullWidth icon="folder">{title}</Button>
    <div id="projected" className="uf-overflow-mask" data-uf-overflow-end="" style={{width:180,overflow:'hidden',whiteSpace:'nowrap'}}>
      <Text as="span" inset="none" membrane={false}>{title}</Text>
    </div>
    <style>{`.uf-tabs-tab{max-width:180px}main{background:var(--uf-color-surface-main);color:var(--uf-color-fg)}`}</style>
  </main>
}
createRoot(document.getElementById('root')!).render(<StrictMode><Fixture /></StrictMode>)
