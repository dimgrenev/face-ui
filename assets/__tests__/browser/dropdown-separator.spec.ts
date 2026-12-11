import { expect, test } from './test'
import { hooks, open } from './helpers'
import type { Hooks } from './fixtures/menu.fixture'

const { renderMenu } = hooks<Hooks>()
test('dropdown separators retain their membrane and align to the controls’ inner text edges', { tag: ['@layout', '@css'] }, async ({ page }) => {
  await open(page, 'menu')
  for (const theme of ['light', 'dark']) for (const dir of ['ltr', 'rtl']) for (const density of ['', 'uf-compact', 'uf-large']) {
    await page.evaluate(({ theme, dir, density }) => {
      document.documentElement.dataset.theme = theme
      document.documentElement.dir = dir
      document.body.className = density
    }, { theme, dir, density })
    await renderMenu(page, { open: true })
    const menu = page.getByRole('menu')
    await expect(menu).toBeVisible()
    const geometry = await menu.evaluate(node => {
      const row = [...node.querySelectorAll<HTMLElement>('.uf-menu-item')].find(row => row.textContent === 'Print')!
      const line = node.querySelector<HTMLElement>('.uf-menu-separator')!
      const label = row.querySelector('.uf-menu-itemLabel')!.getBoundingClientRect()
      const r = row.getBoundingClientRect(), l = line.getBoundingClientRect()
      const panel = node.closest('.uf-menu-contentPanel') || document.querySelector('.uf-menu-contentPanel')!
      const panelStyle = getComputedStyle(panel), lineStyle = getComputedStyle(line)
      return { left: l.left - r.left, right: r.right - l.right,
        labelStart: getComputedStyle(row).direction === 'rtl' ? label.right - l.right : l.left - label.left,
        expected: parseFloat(getComputedStyle(row).paddingInlineStart),
        controlRadius: getComputedStyle(row).borderTopLeftRadius,
        surfaceRadius: panelStyle.borderTopLeftRadius,
        borderColor: panelStyle.borderTopColor,
        separatorColor: lineStyle.backgroundColor,
        membrane: line.parentElement!.classList.contains('uf-membrane'),
        overflow: node.scrollWidth > node.clientWidth }
    })
    const color = theme === 'dark' ? 'rgba(255, 255, 255, 0.12)' : 'rgba(0, 0, 0, 0.04)'
    expect(geometry.controlRadius).toBe('6px')
    expect(geometry.surfaceRadius).toBe('12px')
    expect(geometry.borderColor).toBe(color)
    expect(geometry.separatorColor).toBe(color)
    expect(geometry.membrane).toBe(true)
    expect(geometry.overflow).toBe(false)
    expect(geometry.left).toBeCloseTo(geometry.expected, 1)
    expect(geometry.right).toBeCloseTo(geometry.expected, 1)
    expect(geometry.labelStart).toBeCloseTo(0, 1)
  }
})
