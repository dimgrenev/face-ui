import { test, expect } from './test'
import { open } from './helpers'

test('fade windows preserve opaque text rails and the owner gap before visible metadata', {tag:['@css','@layout','@intl','@react']}, async ({page}) => {
  await open(page, 'text-overflow')
  await page.mouse.move(900,600)
  for (const direction of ['ltr','rtl']) {
    await page.evaluate(dir => document.documentElement.dir = dir, direction)
    const caption = page.locator('#moving .uf-text__content')
    await expect.poll(() => caption.evaluate(node => parseFloat(getComputedStyle(node).paddingInlineStart))).toBeGreaterThan(0)
    const rail = await caption.evaluate(node => {
      const box = node.getBoundingClientRect(), parent = node.parentElement!, root = parent.getBoundingClientRect();
      const css = getComputedStyle(node), outer = getComputedStyle(parent);
      return {start:box.left+parseFloat(css.paddingLeft),end:box.right-parseFloat(css.paddingRight),
        normalStart:root.left+parseFloat(outer.paddingLeft),normalEnd:root.right-parseFloat(outer.paddingRight)};
    })
    expect(rail.start).toBeCloseTo(rail.normalStart,3)
    expect(rail.end).toBeCloseTo(rail.normalEnd,3)
    const row = page.locator('[data-overflow-date-row]')
    const label = row.locator('.uf-tile__label')
    await expect.poll(() => label.evaluate(node => parseFloat(getComputedStyle(node).paddingInlineEnd))).toBeGreaterThan(0)
    const boundary = await row.evaluate((node,dir) => {
      const label = node.querySelector('.uf-tile__label')!.getBoundingClientRect();
      const range = document.createRange();range.selectNodeContents(node.querySelector('[data-part="meta"] .uf-text__content')!);
      const meta=range.getBoundingClientRect(), gap=parseFloat(getComputedStyle(node).columnGap)||0;
      return dir==='ltr'?{distance:meta.left-label.right,gap}:{distance:label.left-meta.right,gap};
    },direction)
    // Fractional glyph advances and CSS layout use different rounding grids.
    expect(boundary.distance).toBeCloseTo(boundary.gap,1)
    for (const scale of [0.75,1.5]) {
      await row.evaluate((node,value)=>{node.style.transform=`scale(${value})`;node.style.transformOrigin='center'},scale)
      // Geometry is read in viewport coordinates and converted back to CSS
      // pixels; scaled previews must preserve the same painted endpoint.
      await page.evaluate(()=>window.dispatchEvent(new Event('resize')))
      const scaled=await row.evaluate((node,dir)=>{
        const label=node.querySelector('.uf-tile__label')!.getBoundingClientRect();
        const range=document.createRange();range.selectNodeContents(node.querySelector('[data-part="meta"] .uf-text__content')!);
        const meta=range.getBoundingClientRect();return dir==='ltr'?label.right-meta.left:meta.right-label.left;
      },direction)
      expect(scaled).toBeCloseTo(-boundary.gap*scale,1)
    }
    await row.evaluate(node=>node.style.removeProperty('transform'))
  }
})

test('caption masks follow real overflow without changing layout, icons, actions or full text', {tag:['@css','@layout','@pointer','@react']}, async ({page}) => {
  const errors: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  await open(page, 'text-overflow')
  await page.mouse.move(900, 600)
  const caption = page.locator('#static .uf-text__content')
  await expect(caption).toHaveAttribute('data-uf-overflow-end', '')
  await expect(caption).not.toHaveAttribute('data-uf-overflow-start')
  await expect(caption).toHaveCSS('text-overflow', 'clip')
  expect(await caption.evaluate(node => getComputedStyle(node).maskImage)).toContain('linear-gradient')
  await expect(page.locator('#static .uf-text__icon')).toHaveCSS('mask-image', 'none')
  await expect(page.locator('#fitting .uf-text__content')).toHaveCSS('mask-image', 'none')
  await expect(page.locator('#ellipsis .uf-text__content')).toHaveCSS('text-overflow', 'ellipsis')
  await expect(page.locator('#ellipsis .uf-text__content')).toHaveCSS('mask-image', 'none')
  for (const selector of ['[data-overflow-tile] .uf-tile__label', '#button .uf-button__label', '.uf-select__value .uf-text__content', '.uf-tabs-tabLabel', '[data-overflow-composed] .uf-text__content']) {
    await expect(page.locator(selector)).toHaveAttribute('data-uf-overflow-end', '')
    expect(await page.locator(selector).evaluate(node => getComputedStyle(node).maskImage)).toContain('linear-gradient')
  }
  expect(await page.locator('[data-overflow-tile] [data-part="icon"]').evaluateAll(nodes => nodes.every(node => getComputedStyle(node).maskImage === 'none'))).toBe(true)
  await expect(page.locator('[data-overflow-tile] [data-part="actions"]')).toHaveCSS('mask-image', 'none')
  await expect(page.locator('.uf-select__indicator')).toHaveCSS('mask-image', 'none')
  const bounds = await page.locator('[data-overflow-tile]').boundingBox()
  await page.locator('[data-overflow-tile] .uf-tile__label').click()
  expect(await page.evaluate(() => Reflect.get(window, 'overflowClicked'))).toBe(true)
  await page.getByRole('button', {name:'Close entity'}).click()
  expect(await page.evaluate(() => Reflect.get(window, 'overflowClosed'))).toBe(true)
  expect(await page.locator('[data-overflow-tile]').boundingBox()).toEqual(bounds)
  const original = await caption.textContent()
  await page.evaluate(() => Reflect.get(window, 'setOverflowWidth')(1200))
  await expect(caption).not.toHaveAttribute('data-uf-overflow-end')
  await expect(caption).toHaveCSS('mask-image', 'none')
  expect(await caption.textContent()).toBe(original)
  await page.evaluate(() => Reflect.get(window, 'setOverflowText')('Short'))
  await page.evaluate(() => Reflect.get(window, 'setOverflowWidth')(220))
  await expect(caption).toHaveCSS('mask-image', 'none')
  await page.evaluate(() => Reflect.get(window, 'setOverflowText')('Long title '.repeat(30)))
  await expect(caption).toHaveAttribute('data-uf-overflow-end', '')
  await page.evaluate(() => document.documentElement.dir = 'rtl')
  await expect(caption).toHaveAttribute('data-uf-overflow-rtl', '')
  expect(await caption.evaluate(node => getComputedStyle(node).maskImage)).toContain('to left')
  expect(errors).toEqual([])
})

test('hover and keyboard reading fade only concealed ends in LTR and RTL, and reduced motion stays static', {tag:['@css','@layout','@focus','@pointer','@intl','@react']}, async ({page}) => {
  await open(page, 'text-overflow')
  await page.mouse.move(900, 600)
  await page.clock.install()
  await page.clock.pauseAt(new Date())
  const root = page.locator('#moving'), caption = root.locator('.uf-text__content')
  for (const direction of ['ltr','rtl']) {
    await page.evaluate(dir => document.documentElement.dir = dir, direction)
    await page.clock.runFor(40)
    await expect(caption).toHaveAttribute('data-uf-overflow-end', '')
    await expect(caption).not.toHaveAttribute('data-uf-overflow-start')
    const before = await root.boundingBox()
    await root.hover()
    await page.clock.runFor(120)
    await expect(caption).toHaveAttribute('data-uf-overflow-start', '')
    await expect(caption).toHaveAttribute('data-uf-overflow-end', '')
    await page.clock.runFor(3000)
    await expect(caption).toHaveAttribute('data-uf-overflow-start', '')
    await expect(caption).not.toHaveAttribute('data-uf-overflow-end')
    expect(await root.boundingBox()).toEqual(before)
    await page.mouse.move(900,600)
    await expect(caption).not.toHaveAttribute('data-uf-overflow-start')
    await expect(caption).toHaveAttribute('data-uf-overflow-end', '')
  }
  await root.focus()
  await page.clock.runFor(150)
  await expect(caption).toHaveAttribute('data-uf-overflow-start', '')
  await page.evaluate(() => (document.activeElement as HTMLElement)?.blur())
  await expect(caption).not.toHaveAttribute('data-uf-overflow-start')
  await page.emulateMedia({reducedMotion:'reduce'})
  await root.hover()
  await page.clock.runFor(3000)
  expect(await caption.evaluate(node => node.scrollLeft)).toBe(0)
  await expect(caption).toHaveAttribute('data-uf-overflow-end', '')
})

test('forced colours retain a visible overflow cue without fading contrast', {tag:['@css','@forced-colors']}, async ({page}) => {
  await page.emulateMedia({forcedColors:'active'})
  await open(page,'text-overflow')
  const caption = page.locator('#static .uf-text__content')
  await expect(caption).toHaveAttribute('data-uf-overflow-end','')
  await expect(caption).toHaveCSS('mask-image','none')
  await expect(caption).toHaveCSS('text-overflow','ellipsis')
})

test('custom content windows share the caption mask without layout effects and preserve forced-colour contrast', {tag:['@css','@layout','@intl','@react','@forced-colors']}, async ({page}) => {
  await open(page,'text-overflow')
  const viewport=page.locator('#projected'), before=await viewport.boundingBox()
  await expect(viewport).toHaveCSS('mask-image',/linear-gradient/)
  await viewport.evaluate(node=>{
    node.removeAttribute('data-uf-overflow-end')
    node.setAttribute('data-uf-overflow-start','')
    node.setAttribute('data-uf-overflow-rtl','')
  })
  await expect(viewport).toHaveCSS('mask-image',/to left/)
  expect(await viewport.boundingBox()).toEqual(before)
  await viewport.evaluate(node=>{
    node.setAttribute('data-uf-overflow-axis','block')
    node.setAttribute('data-uf-overflow-end','')
    ;(node as HTMLElement).style.setProperty('--uf-overflow-block-fade-size','2px')
  })
  await expect(viewport).toHaveCSS('--uf-overflow-mask-direction','to bottom')
  await expect(viewport).toHaveCSS('mask-image',/linear-gradient/)
  expect(await viewport.evaluate(node=>getComputedStyle(node).maskImage)).toContain('2px')
  expect(await viewport.boundingBox()).toEqual(before)
  await page.emulateMedia({forcedColors:'active'})
  await expect(viewport).toHaveCSS('mask-image','none')
  await page.emulateMedia({forcedColors:'none'})
  await viewport.evaluate(node=>{
    node.removeAttribute('data-uf-overflow-start')
    node.removeAttribute('data-uf-overflow-end')
  })
  await expect(viewport).toHaveCSS('mask-image','none')
})

test('nested captions fade inside the text window without moving icons or fading the root rail', {tag:['@css','@layout','@intl','@react']}, async ({page}) => {
  await open(page, 'text-overflow')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  for (const dir of ['ltr', 'rtl']) {
    await page.evaluate(value => document.documentElement.dir = value, dir)
    for (const kind of ['zero', 'plain', 'composed', 'button']) {
      const row = page.locator('[data-depth="' + kind + '"]')
      const caption = row.locator('.uf-overflow-label')
      await expect(caption).toHaveAttribute('data-uf-overflow-end', '')
      const bounds = await caption.boundingBox()
      // Resolve both stops at the actual caption width, including narrow RTL rows.
      const measureStop = (edge: 'start' | 'end') => caption.evaluate((el, side) => {
        const css = getComputedStyle(el)
        const probe = document.createElement('span')
        probe.style.cssText = `display:block;height:0;width:var(--uf-overflow-mask-${side})`
        el.append(probe)
        const width = probe.getBoundingClientRect().width
        probe.remove()
        return [width, Math.min(parseFloat(css.fontSize) + 2, el.clientWidth / 4)]
      }, edge)
      const [end, endLimit] = await measureStop('end')
      expect(end).toBeCloseTo(endLimit, 0)
      await caption.evaluate((el, sign) => { el.scrollLeft = sign * el.scrollWidth }, dir === 'rtl' ? -1 : 1)
      await expect(caption).toHaveAttribute('data-uf-overflow-start', '')
      await expect(caption).not.toHaveAttribute('data-uf-overflow-end')
      const [stop, expected] = await measureStop('start')
      if (kind === 'zero') expect(stop).toBeLessThan(expected)
      else expect(stop).toBeCloseTo(expected, 0)
      expect(await caption.boundingBox()).toEqual(bounds)
      await expect(row.locator('[data-part="icon"]')).toHaveCSS('mask-image', 'none')
      await caption.evaluate(el => { el.scrollLeft = 0 })
      await expect(caption).not.toHaveAttribute('data-uf-overflow-start')
    }
  }
})
