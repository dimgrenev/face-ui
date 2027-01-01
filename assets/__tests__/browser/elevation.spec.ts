import { expect, test, type Locator } from './test'
import { hooks, open } from './helpers'
import type { Hooks as ToastHooks } from './fixtures/toast.fixture'
import type { Hooks as OverlayHooks } from './fixtures/floating-overlay.fixture'
import type { Hooks as MenuHooks } from './fixtures/menu.fixture'

async function expectElevation(surface: Locator, level: number) {
  await expect(surface).toBeVisible()
  const shadows = await surface.evaluate((node, level) => {
    const probe = document.body.appendChild(document.createElement('div'))
    probe.style.boxShadow = 'var(--uf-elevation-' + level + ')'
    const result = ['dark', 'light'].map(theme => {
      document.documentElement.dataset.theme = theme
      return { actual: getComputedStyle(node).boxShadow, expected: getComputedStyle(probe).boxShadow }
    })
    probe.remove()
    return result
  }, level)
  expect(shadows[0].actual).not.toBe('none')
  expect(shadows[0].actual).toBe(shadows[0].expected)
  expect(shadows[1]).toEqual(shadows[0])
}

test('Floating surfaces keep the same elevation in both themes', { tag: ['@css'] }, async ({ page }) => {
  await open(page, 'surface-geometry')
  await expect(page.locator('#auto')).toHaveCSS('box-shadow', 'none')
  for (const [trigger, surface] of [
    ['#launch-overlay', '.uf-overlay-content'],
    ['#launch-menu', '.uf-menu-contentPanel'],
    ['#launch-select', '.uf-select__contentPanel'],
    ['#popups [data-scope="date"][data-part="trigger"]', '.uf-date__contentPanel'],
    ['#popups [data-scope="navigation"][data-part="trigger"]', '.uf-navigation-content'],
  ]) {
    await page.locator(trigger).click()
    await expectElevation(page.locator(surface).last(), 3)
    await page.keyboard.press('Escape')
  }
  await open(page, 'floating-overlay')
  await hooks<OverlayHooks>().renderFloating(page, { scoped: true })
  await page.locator('#trigger').hover()
  const tooltip = page.getByRole('tooltip')
  await expectElevation(tooltip, 2)
  await expect(tooltip.locator('..')).toHaveCSS('overflow', 'visible')

  await open(page, 'toast')
  const { renderToasterInModal, showToast } = hooks<ToastHooks>()
  await renderToasterInModal(page)
  await page.getByRole('button', { name: 'Open work' }).click()
  await expectElevation(page.getByRole('dialog', { name: 'Work' }), 5)
  await showToast(page, { title: 'Saved', duration: 0 })
  await expectElevation(page.getByRole('status', { name: 'Saved' }), 2)
})

test('Long menus scroll inside the elevated surface', { tag: ['@css', '@layout'] }, async ({ page }) => {
  await page.setViewportSize({ width: 800, height: 240 })
  await open(page, 'menu')
  await hooks<MenuHooks>().renderMenu(page, {
    items: Array.from({ length: 25 }, (_, i) => ({ label: 'Action ' + i, value: String(i) })),
  })
  await page.locator('#trigger').click()
  const list = page.getByRole('menu')
  await expect(list).toBeVisible()
  await expect(page.locator('.uf-menu-content')).toHaveCSS('overflow', 'visible')
  await expect.poll(() => list.evaluate(node => node.scrollHeight > node.clientHeight)).toBe(true)
  await list.evaluate(node => { node.scrollTop = node.scrollHeight })
  await expect(page.getByRole('menuitem', { name: 'Action 24' })).toBeInViewport()
})
