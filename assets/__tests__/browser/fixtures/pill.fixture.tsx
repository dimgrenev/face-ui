import { createRoot } from 'react-dom/client'
import { Button, Badge, Icon, Text, Select, Tabs, Input } from '../../../../index'
import { Membrane } from '../../../adapters/react/Membrane'

const text = (value: string) => <Text as="span" inset="none" membrane={false}>{value}</Text>
function Fixture() {
  return <>
    <div id="row" style={{ display: 'flex', gap: 0 }}>
      <Button id="plain">Label</Button>
      <Button id="pill" variant="outline" onClick={()=>Reflect.set(window,'pillClicked',true)}>Label</Button>
      <Button id="leading" variant="outline" icon={<Icon name="close" />}>Label</Button>
      <Button id="trailing" variant="outline" icon={<Icon name="close" />} iconPosition="end">Label</Button>
      <Button id="icon" variant="outline" icon={<Icon name="close" />} iconOnly aria-label="Close" />
      <Badge id="badge">Badge</Badge>
    </div>
    <div id="rails" style={{display:'flex',flexDirection:'column',alignItems:'flex-start'}}>
      <Text id="rail-text">Chats</Text>
      <Button id="rail-plain">Label</Button>
      <Button id="rail-pill" variant="outline">Label</Button>
      <Tabs aria-label="Rail tabs" renderPanels={false} items={[{value:'all',label:'All',panelId:'all'},{value:'chats',label:'Chats',panelId:'chats'}]} />
      <Input id="rail-input" aria-label="Plain rail input" defaultValue="Label" />
      <Input id="rail-input-pill" aria-label="Rounded rail input" className="uf-rounded-full" defaultValue="Label" />
      <Select aria-label="Plain rail select" items={[{value:'a',label:'Label'}]} defaultValue="a" />
      <Select aria-label="Rounded rail select" className="uf-rounded-full" items={[{value:'a',label:'Label'}]} defaultValue="a" />
    </div>
    <div id="wrapped-row" style={{display:'flex',flexWrap:'wrap',width:180,gap:0}}>
      {['A','B','C','D'].map(id=><Button id={'wrap-'+id} key={id} variant="outline">Label {id}</Button>)}
    </div>
    <div style={{transform:'scale(0.25)',transformOrigin:'left top'}}>
      <Button id="scaled-plain">Plain control</Button>
      <Membrane as="div" fullWidth style={{width:100}}>
        <div id="scaled-wrap" className="uf-pill" style={{paddingBlock:'var(--uf-control-pad-y)',lineHeight:'var(--uf-control-line-height)'}}>
          {text('Alpha beta gamma delta')}
        </div>
      </Membrane>
    </div>
    <Select id="select" aria-label="Geometry selector" className="uf-rounded-full" items={[{value:'a',label:'Choice'}]} defaultValue="a" fullWidth={false} />
    <div id="icon-tabs"><Tabs items={[{value:'one',label:'One',icon:'close'},{value:'two',label:'Two'}]} defaultValue="one" /></div>
    <div id="input-constraint" style={{width:260}}>
      <Input id="search" aria-label="Pill search" className="uf-rounded-full" icon="search" defaultValue="Find" />
      <Input id="editable" aria-label="Pill editor" className="uf-rounded-full" multiline defaultValue="Edit" clearable />
      <Text id="text-pill" className="uf-pill" icon="close">Text pill</Text>
    </div>
    <div id="constraint" style={{width:260}}>
      <Membrane as="div" fullWidth>
        <div id="adaptive" className="uf-pill" style={{boxSizing:'border-box',paddingBlock:'var(--uf-control-pad-y)',lineHeight:'var(--uf-control-line-height)'}}>
          {text('Alpha beta gamma delta')}
        </div>
      </Membrane>
    </div>
  </>
}
createRoot(document.getElementById('root')!).render(<Fixture />)
