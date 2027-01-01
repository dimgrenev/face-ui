import { test, expect } from './test'
import { open } from './helpers'

test('pill outsets belong to text ends and preserve membrane gaps and adaptive wrapping', {tag:['@css','@layout','@pointer','@react']}, async ({page})=>{
  const errors:string[]=[]
  page.on('pageerror',error=>errors.push(error.message))
  await open(page,'pill')
  expect(await page.evaluate(()=>typeof CSS.registerProperty)).toBe('function')
  expect(await page.locator('#scaled-plain').evaluate(node=>getComputedStyle(node).getPropertyValue('--uf-pill-extra-start'))).toBe('0px')
  await expect(page.locator('#scaled-wrap')).toHaveAttribute('data-uf-pill-multiline','')
  const read=()=>page.evaluate(()=>{
    const shape=(id:string)=>{
      const el=document.getElementById(id)!,s=getComputedStyle(el),r=el.getBoundingClientRect()
      return{left:r.left,right:r.right,width:r.width,start:parseFloat(s.paddingInlineStart),end:parseFloat(s.paddingInlineEnd),
        top:parseFloat(s.paddingTop),extraStart:parseFloat(s.getPropertyValue('--uf-pill-extra-start')),
        extraEnd:parseFloat(s.getPropertyValue('--uf-pill-extra-end')),radius:s.borderTopLeftRadius,
        multiline:el.hasAttribute('data-uf-pill-multiline')}
    }
    return{plain:shape('plain'),pill:shape('pill'),leading:shape('leading'),trailing:shape('trailing'),icon:shape('icon'),badge:shape('badge'),adaptive:shape('adaptive')}
  })
  for(const direction of ['ltr','rtl']){
    await page.evaluate(dir=>document.documentElement.dir=dir,direction)
    // Re-measure after direction changes without changing any component props.
    await page.setViewportSize({width:direction==='ltr'?1200:1201,height:700})
    await expect.poll(async()=>(await read()).pill.extraStart).toBe(2)
    const g=await read()
    expect(g.pill.start-g.plain.start).toBe(2)
    expect(g.pill.end-g.plain.end).toBe(2)
    expect(g.leading.extraStart).toBe(0);expect(g.leading.extraEnd).toBe(2)
    expect(g.leading.start).toBe(g.leading.top)
    expect(g.trailing.extraStart).toBe(2);expect(g.trailing.extraEnd).toBe(0)
    expect(g.trailing.end).toBe(g.trailing.top)
    expect(g.icon.extraStart+g.icon.extraEnd).toBe(0)
    const row=[g.plain,g.pill,g.leading,g.trailing,g.icon,g.badge]
    for(let i=1;i<row.length;i++)expect(direction==='ltr'?row[i].left-row[i-1].right:row[i-1].left-row[i].right).toBeCloseTo(2,3)
  }
  const trigger=page.getByRole('combobox',{name:'Geometry selector'})
  await expect.poll(()=>trigger.evaluate(node=>getComputedStyle(node).getPropertyValue('--uf-pill-extra-start'))).toBe('2px')
  const selectorGeometry=await trigger.evaluate(node=>{
    const s=getComputedStyle(node)
    return{end:parseFloat(s.paddingInlineEnd),top:parseFloat(s.paddingTop),radius:s.borderTopLeftRadius}
  })
  expect(selectorGeometry.end).toBe(selectorGeometry.top)
  expect(selectorGeometry.radius).toBe('9999px')
  const tabs=await page.locator('#icon-tabs').getByRole('tab').evaluateAll(nodes=>nodes.map(node=>{
    const s=getComputedStyle(node),label=node.querySelector('.uf-tabs-tabLabel')!,range=document.createRange()
    range.selectNodeContents(label)
    return{start:parseFloat(s.paddingInlineStart),top:parseFloat(s.paddingTop),extra:s.getPropertyValue('--uf-pill-extra-start'),
      label:label.getBoundingClientRect().width,natural:range.getBoundingClientRect().width}
  }))
  expect(tabs[0].start).toBe(tabs[0].top);expect(tabs[0].extra).toBe('0px')
  expect(tabs[1].extra).toBe('2px')
  for(const tab of tabs)expect(tab.label).toBeGreaterThanOrEqual(tab.natural-0.01)
  await page.evaluate(()=>document.getElementById('constraint')!.style.width='100px')
  await expect.poll(async()=>(await read()).adaptive.multiline).toBe(true)
  const narrow=(await read()).adaptive
  expect(narrow.extraStart+narrow.extraEnd).toBe(0)
  expect(narrow.radius).not.toBe('9999px')
  await page.evaluate(()=>document.getElementById('constraint')!.style.width='400px')
  await expect.poll(async()=>(await read()).adaptive.extraStart).toBe(2)
  expect((await read()).adaptive.multiline).toBe(false)
  const painted=await page.locator('#pill').boundingBox()
  // Native pointer coordinates are integers in WebKit/Firefox. Pick a pixel
  // inside the projected hit region, before the nominal membrane cell.
  const nominal=await page.locator('#pill').locator('..').boundingBox()
  const capX=Math.floor(painted!.x)
  expect(capX).toBeLessThan(nominal!.x)
  await page.mouse.click(capX,painted!.y+painted!.height/2)
  expect(await page.evaluate(()=>Reflect.get(window,'pillClicked'))).toBe(true)
  await trigger.click()
  await expect(page.getByRole('option',{name:'Choice'})).toBeVisible()
  await page.keyboard.press('Escape')
  const search=page.getByRole('textbox',{name:'Pill search'})
  const searchShell=search.locator('..')
  await expect(searchShell).toHaveAttribute('data-uf-pill-active','')
  const inputGeometry=await search.evaluate(node=>{
    const shell=node.parentElement!,css=getComputedStyle(node),s=getComputedStyle(shell)
    const measure=document.createElement('i')
    measure.style.cssText='position:absolute;width:var(--uf-control-pad-text)'
    shell.append(measure)
    const base=measure.getBoundingClientRect().width
    measure.remove()
    return{start:s.getPropertyValue('--uf-pill-extra-start'),end:s.getPropertyValue('--uf-pill-extra-end'),
      textEnd:parseFloat(css.paddingInlineEnd),base,
      iconInset:parseFloat(getComputedStyle(shell.querySelector('.uf-input__icon')!).insetInlineStart),top:parseFloat(css.paddingTop)}
  })
  expect(inputGeometry.start).toBe('0px');expect(inputGeometry.end).toBe('2px')
  expect(inputGeometry.textEnd).toBe(inputGeometry.base+2)
  expect(inputGeometry.iconInset).toBe(inputGeometry.top)
  const editor=page.getByRole('textbox',{name:'Pill editor'})
  const editorShell=editor.locator('..')
  await expect(editorShell).toHaveAttribute('data-uf-pill-active','')
  expect(await editorShell.evaluate(node=>getComputedStyle(node).getPropertyValue('--uf-pill-extra-end'))).toBe('0px')
  await editor.fill('First line\nSecond line\nThird line')
  await expect(editorShell).toHaveAttribute('data-uf-pill-multiline','')
  expect(await editor.evaluate(node=>getComputedStyle(node).borderTopLeftRadius)).not.toBe('9999px')
  await editor.fill('Edit')
  await expect(editorShell).toHaveAttribute('data-uf-pill-active','')
  await editorShell.getByRole('button',{name:'Clear'}).click()
  await expect(editor).toHaveValue('')
  await expect(editor).toBeFocused()
  await expect.poll(()=>editorShell.evaluate(node=>getComputedStyle(node).getPropertyValue('--uf-pill-extra-end'))).toBe('2px')
  expect(await page.locator('#text-pill').evaluate(node=>{
    const s=getComputedStyle(node);return parseFloat(s.paddingInlineStart)-parseFloat(s.paddingTop)
  })).toBe(0)
  expect(errors).toEqual([])
})

test('pill paint does not enlarge nominal cells or move text rails', {tag:['@css','@layout','@react']}, async({page})=>{
  await open(page,'pill')
  for(const direction of ['ltr','rtl']){
    await page.evaluate(dir=>document.documentElement.dir=dir,direction)
    const read=()=>page.locator('#rails').evaluate(parent=>{
      const rtl=getComputedStyle(parent).direction==='rtl'
      const edge=(node:Element)=>{const range=document.createRange();range.selectNodeContents(node);const r=range.getBoundingClientRect();return rtl?r.right:r.left}
      const control=(id:string)=>document.getElementById(id)!
      const plain=control('rail-plain'),pill=control('rail-pill')
      const inputEdge=(id:string)=>{const el=control(id),r=el.getBoundingClientRect(),css=getComputedStyle(el);return rtl?r.right-parseFloat(css.paddingRight):r.left+parseFloat(css.paddingLeft)}
      return{edges:[edge(control('rail-text').querySelector('.uf-text__content')!),edge(plain.querySelector('[data-part="text"]')!),edge(pill.querySelector('[data-part="text"]')!),edge(parent.querySelector('[role="tab"] .uf-tabs-tabLabel')!),inputEdge('rail-input'),inputEdge('rail-input-pill'),...Array.from(parent.querySelectorAll('.uf-select__value')).map(edge)],
        plain:plain.parentElement!.getBoundingClientRect().width,pill:pill.parentElement!.getBoundingClientRect().width,
        paint:pill.getBoundingClientRect().width-plain.getBoundingClientRect().width}
    })
    await expect.poll(async()=>{const r=await read();return Math.max(...r.edges)-Math.min(...r.edges)}).toBeLessThan(0.01)
    const r=await read();expect(r.pill).toBeCloseTo(r.plain,3);expect(r.paint).toBeCloseTo(4,3)
    const wrapped=await page.locator('#wrapped-row button').evaluateAll(nodes=>nodes.map(node=>{
      const r=node.getBoundingClientRect(),p=node.parentElement!.getBoundingClientRect()
      return{top:p.top,left:p.left,right:p.right,paintLeft:r.left,paintRight:r.right}
    }))
    for(let i=1;i<wrapped.length;i++){
      if(wrapped[i].top===wrapped[i-1].top)expect(direction==='ltr'?wrapped[i].paintLeft-wrapped[i-1].paintRight:wrapped[i-1].paintLeft-wrapped[i].paintRight).toBeCloseTo(2,3)
      else expect(direction==='ltr'?wrapped[i].left:wrapped[i].right).toBeCloseTo(direction==='ltr'?wrapped[0].left:wrapped[0].right,3)
    }
  }
})

test('pill clearance follows visual order and live sibling visibility', {tag:['@css','@layout','@react']}, async({page})=>{
  await open(page,'pill')
  await page.evaluate(()=>{
    document.getElementById('leading')!.parentElement!.style.order='-1'
  })
  for(const direction of ['ltr','rtl']) for(const flow of ['row','row-reverse']){
    await page.evaluate(({direction,flow})=>{
      document.documentElement.dir=direction
      document.getElementById('row')!.style.flexDirection=flow
    },{direction,flow})
    const gaps=()=>page.locator('#row').evaluate(row=>{
      const boxes=Array.from(row.children).map(cell=>cell.firstElementChild!.getBoundingClientRect())
        .filter(rect=>rect.width>0).sort((a,b)=>a.left-b.left)
      return boxes.slice(1).map((box,i)=>box.left-boxes[i].right)
    })
    for(const display of ['none','']){
      // A non-pill sibling has no geometry observer of its own. Its visibility
      // still changes which two surfaces share the external clearance.
      await page.evaluate(display=>document.getElementById('plain')!.parentElement!.style.display=display,display)
      await expect.poll(async()=>(await gaps()).every(gap=>Math.abs(gap-2)<0.01)).toBe(true)
    }
  }
})

test('rounded textarea stays intrinsically sized without native field-sizing', {tag:['@css','@layout','@native','@react']}, async({page})=>{
  await page.addInitScript(()=>{
    const supports=CSS.supports.bind(CSS)
    CSS.supports=((...args:string[])=>args[0]==='field-sizing'?false:Reflect.apply(supports,CSS,args)) as typeof CSS.supports
  })
  await open(page,'pill')
  const editor=page.getByRole('textbox',{name:'Pill editor'})
  await editor.fill('Alpha beta gamma delta')
  const samples=()=>editor.evaluate(field=>{
    const node=field as HTMLTextAreaElement
    return{height:node.clientHeight,scroll:node.scrollHeight,multiline:node.parentElement!.hasAttribute('data-uf-pill-multiline')}
  })
  const settle=()=>page.evaluate(()=>new Promise<void>(resolve=>{
    let frames=0;const next=()=>++frames===12?resolve():requestAnimationFrame(next);requestAnimationFrame(next)
  }))
  for(const width of [100,120,140,160,180,200,220,260,180,120,260]){
    await page.locator('#input-constraint').evaluate((node,width)=>(node as HTMLElement).style.width=width+'px',width)
    await settle();const first=await samples();await settle();const second=await samples()
    expect(second,JSON.stringify({width,first,second})).toEqual(first)
    expect(second.scroll,JSON.stringify({width,...second})).toBeLessThanOrEqual(second.height)
  }
})
