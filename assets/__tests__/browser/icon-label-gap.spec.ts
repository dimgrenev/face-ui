import type { ReactNode } from 'react'
import { open, type MountWindow } from './helpers'
import { test, expect } from './test'

test('icon/label spacing follows one token across composition, density and direction', { tag: ['@layout', '@css'] }, async ({ page }) => {
  await open(page, 'mount')
  for (const theme of ['light', 'dark']) for (const dir of ['ltr', 'rtl']) for (const density of ['', 'uf-compact', 'uf-large']) {
    await page.evaluate(({ theme, dir, density }) => {
      const { React: R, renderProps, propComponents: C, propEvents } = window as unknown as MountWindow
      document.documentElement.dataset.theme = theme
      document.documentElement.dir = dir
      document.body.className = density
      // Control/block layout may vary without changing the icon/label contract.
      document.body.style.setProperty('--uf-control-gap', '13px')
      const icon = () => R.createElement(C.Icon, { name: 'folder', className: 'gap-icon' })
      const label = () => R.createElement(C.Text, { inset: 'none', membrane: false, className: 'gap-label' }, 'Label')
      const pair = (id: string, child: ReactNode) => R.createElement('div', { key: id, 'data-gap-case': id }, child)
      const nested = (membrane: boolean) => R.createElement(C.Button, { icon: icon(), iconOnly: true, membrane, 'aria-label': 'Expand', onClick: () => propEvents.push('expand') })
      renderProps('Text', { as: 'div', inset: 'none', membrane: false, style: { display: 'grid', gap: 10 }, children: [
        pair('button', R.createElement(C.Button, { icon: icon() }, label())),
        pair('selector', R.createElement(C.Button, { icon: icon(), chevron: 'down' }, label())),
        pair('text', R.createElement(C.Text, { icon: icon(), inset: 'none', membrane: false }, label())),
        pair('tile-icon', R.createElement(C.Tile, { icon: icon() }, label())),
        pair('tile-leading', R.createElement(C.Tile, { leading: icon() }, label())),
        pair('tile-button', R.createElement(C.Tile, { leading: nested(true) }, label())),
        pair('tile-button-bare', R.createElement(C.Tile, { leading: nested(false) }, label())),
        pair('tile-spacious', R.createElement(C.Tile, { leading: R.createElement('span', null, nested(true)), density: 'spacious' }, label())),
        pair('badge', R.createElement(C.Badge, null, icon(), label())),
        pair('accordion', R.createElement(C.Accordion, { items: [{ value: 'one', label: label(), icon: icon(), content: 'Details' }] })),
        pair('tabs', R.createElement(C.Tabs, { items: [{ value: 'one', label: label(), icon: icon() }] })),
        pair('navigation', R.createElement(C.Navigation, { items: [{ value: 'one', label: label(), icon: icon() }] })),
        pair('select', R.createElement(C.Select, { 'aria-label': 'Choose', defaultValue: 'one', items: [{ value: 'one', label: R.createElement(C.Text, { inset: 'none', membrane: false, icon: icon() }, label()) }] })),
        pair('input', R.createElement(C.Input, { icon: icon(), 'aria-label': 'Search', defaultValue: 'Label' })),
      ] })
    }, { theme, dir, density })
    await expect(page.locator('[data-gap-case]')).toHaveCount(14)
    const geometry = await page.locator('[data-gap-case]').evaluateAll(nodes => nodes.map(node => {
      const icon = node.querySelector('.gap-icon')!.getBoundingClientRect()
      const label = node.querySelector('.gap-label')?.getBoundingClientRect()
      const input = node.querySelector('input')
      const rtl = getComputedStyle(node).direction === 'rtl'
      const inputStart = input ? (rtl ? input.getBoundingClientRect().right - parseFloat(getComputedStyle(input).paddingInlineStart) : input.getBoundingClientRect().left + parseFloat(getComputedStyle(input).paddingInlineStart)) : 0
      return { id: node.getAttribute('data-gap-case'), gap: label ? (rtl ? icon.left - label.right : label.left - icon.right) : (rtl ? icon.left - inputStart : inputStart - icon.right), origin: rtl ? node.getBoundingClientRect().right - icon.right : icon.left - node.getBoundingClientRect().left }
    }))
    for (const row of geometry) expect(row.gap, `${theme} ${dir} ${density} ${JSON.stringify(row)}`).toBeCloseTo(8, 1)
    const origins = geometry.filter(row => ['tile-icon', 'tile-leading', 'tile-button', 'tile-button-bare'].includes(row.id!))
    for (const row of origins) expect(row.origin, `${dir} ${density} ${row.id} icon alignment`).toBeCloseTo(origins[0].origin, 1)
  }
  await page.locator('[data-gap-case="tile-button"] button').click()
  expect(await page.evaluate(() => (window as unknown as MountWindow).propEvents)).toContain('expand')
})
