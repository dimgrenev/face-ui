import { expect, test } from './test'
import { open } from './helpers'

test('nested themes resolve text, border, surface and compatibility aliases locally without resetting density', { tag: ['@css'] }, async ({
  page,
}) => {
  await open(page, 'themes')
  await expect(page.getByRole('switch')).toHaveCount(2)
  for (const outer of ['dark', 'light']) {
    await page.evaluate(
      (theme) => (document.documentElement.dataset.theme = theme),
      outer,
    )
    for (const theme of ['light', 'dark']) {
      const panel = page.locator(`section[data-theme="${theme}"]`)
      const mismatches = await panel.evaluate((node) => {
        const probe = document.createElement('span')
        node.append(probe)
        const color = (value: string) => {
          probe.style.color = value
          return getComputedStyle(probe).color
        }
        const failures: string[] = []
        for (const [alias, semantic] of [
          ['--uf-text-color', '--uf-type-text-color'],
          ['--foreground', '--uf-color-foreground'],
          ['--background', '--uf-color-background'],
          ['--border', '--uf-color-border'],
          ['--uf-tile-fg', '--uf-type-control-color'],
          ['--uf-badge-fg', '--uf-color-fg'],
          ['--uf-badge-bg', '--uf-color-hover-bg'],
          ['--uf-card-bg', '--uf-overlay-surface-bg'],
          ['--uf-table-resize-line-color', '--uf-workspace-divider-active-color'],
        ])
          if (color(`var(${alias})`) !== color(`var(${semantic})`))
            failures.push(alias)
        const text = node.querySelector(':scope > .uf-membrane > .uf-text')!
        if (getComputedStyle(text).color !== color('var(--uf-type-text-color)'))
          failures.push('actual Text')
        probe.style.border = 'var(--uf-border-default)'
        if (
          getComputedStyle(probe).borderTopColor !==
          color('var(--uf-color-border)')
        )
          failures.push('actual border')
        probe.remove()
        return failures
      })
      expect(mismatches, `${outer} root / ${theme} island`).toEqual([])
      await expect(
        panel.locator(':scope > .uf-membrane > .uf-switcher'),
      ).toHaveCSS('min-height', '40px')
    }
  }
})

test('nested themes set Text, control and label weights together on hover and return', { tag: ['@css'] }, async ({ page }) => {
  await open(page, 'themes')
  for (const outer of ['dark', 'light']) {
    await page.evaluate(theme => document.documentElement.dataset.theme = theme, outer)
    for (const theme of ['light', 'dark']) {
      const section = page.locator(`section[data-theme="${theme}"]`)
      const text = section.locator(':scope > .uf-membrane > .uf-text')
      const button = section.getByRole('button', { name: theme === 'light' ? 'Light action' : 'Dark action' })
      const weight = theme === 'light' ? 400 : 300
      const state = async (target: number) => {
        for (const el of [button, button.locator('.uf-button__label'), button.locator('.uf-text__content')]) {
          await expect(el).toHaveCSS('font-weight', String(target))
          await expect(el).toHaveCSS('font-variation-settings', `"wght" ${target}`)
        }
        await expect(text).toHaveCSS('font-weight', String(weight))
      }
      await text.hover()
      await state(weight)
      await button.hover()
      await state(weight + 50)
      await text.hover()
      await state(weight)
    }
  }
})

test('contrast follows the painted surface, including nested Text, borders and hover-only inversion', { tag: ['@css'] }, async ({ page }) => {
  await open(page, 'themes')
  for (const theme of ['light', 'dark']) {
    const section = page.locator(`section[data-theme="${theme}"]`)
    const group = section.locator(':scope > [data-examples]')
    const rest = theme === 'light' ? 400 : 300
    const inverse = theme === 'light' ? 300 : 400
    for (const [label, normal, hover] of [
      ['Primary', inverse, inverse + 50],
      ['Accent', inverse, inverse + 50],
      ['Bordered', rest, rest + 50],
      ['Outline', rest, inverse + 50],
    ] as const) {
      const button = group.getByRole('button', { name: label })
      const check = async (target: number) => {
        for (const el of [button, button.locator('.uf-button__label, .uf-text__content').last()]) {
          await expect(el).toHaveCSS('font-weight', String(target))
          await expect(el).toHaveCSS('font-variation-settings', `"wght" ${target}`)
        }
      }
      await group.getByText('Status').hover()
      await check(normal)
      await button.hover()
      await check(hover)
      await group.getByText('Status').hover()
      await check(normal)
    }
    await expect(group.getByText('Positive')).toHaveCSS('font-weight', String(inverse))
    await expect(group.getByText('Status')).toHaveCSS('font-weight', String(rest))
  }
})
