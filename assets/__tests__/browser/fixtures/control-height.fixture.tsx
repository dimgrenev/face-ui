import React from 'react'
import { createRoot } from 'react-dom/client'
import {
  Badge, Button, Checkbox, FaceUiControlProvider, Input, Menu, Radio, SegmentedControl,
  Select, Slider, Switcher, Tabs, Text, Tile, type ControlHeight,
} from '../../../../index'

const items = [{ value: 'one', label: 'One' }, { value: 'two', label: 'Two' }]
const sizes: ControlHeight[] = [20, 24, 28, 32, 36, 40, 44, 48, 52, 56, 60, 64]
createRoot(document.querySelector('#root')!).render(
  <React.Fragment>
    <Button id="baseline">Default</Button>
    <FaceUiControlProvider controlHeight={28}>
      <Button id="inherited">Compact</Button>
      <FaceUiControlProvider bordered><Button id="nested">Compact and bordered</Button></FaceUiControlProvider>
      <Menu controlHeight={36} items={items}>Actions</Menu>
      {sizes.map(controlHeight => {
        const size = { controlHeight }
        return <section key={controlHeight} data-height={controlHeight}>
          <Button {...size}>Label</Button>
          <Button {...size} iconOnly icon="plus">Add</Button>
          <Text {...size}>Body</Text>
          <Badge {...size}>Label</Badge>
          <Tile {...size} actions={<Button iconOnly icon="plus">Add</Button>}>Tile</Tile>
          <Checkbox {...size} label="Check" />
          <Switcher {...size} label="Switch" />
          <Input {...size} label="Field" clearable={false} />
          <Select {...size} aria-label="Choice" items={items} />
          <Tabs {...size} aria-label="Tabs" items={items.map(item => ({ ...item, content: 'Panel' }))} />
          <Radio {...size} aria-label="Radio" items={items} />
          <SegmentedControl {...size} aria-label="Segment" items={items} />
          <Slider {...size} aria-label="Slider" />
        </section>
      })}
    </FaceUiControlProvider>
  </React.Fragment>,
)
