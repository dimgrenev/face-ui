import { expect, test } from './test'
import { open } from './helpers'

test('control heights share one line box, external membranes and portalled defaults', { tag: ['@layout', '@css'] }, async ({ page }) => {
  await open(page, 'control-height')
  await expect(page.locator('#baseline')).toHaveCSS('height', '32px')
  await expect(page.locator('#inherited')).toHaveCSS('height', '28px')
  await expect(page.locator('#nested')).toHaveCSS('height', '28px')
  const rows = page.locator('section[data-height]')
  await expect(rows).toHaveCount(12)
  for (const theme of ['dark', 'light']) {
    await page.evaluate(theme => { document.documentElement.dataset.theme = theme }, theme)
    const mismatches = await rows.evaluateAll(rows => rows.flatMap(row => {
      const expected = Number(row.getAttribute('data-height'))
      const samples = [
        '.uf-button:not([data-icon-only])', '.uf-button[data-icon-only]', '.uf-text[data-inset="control"]',
        '.uf-badge', '.uf-tile', '.uf-checkbox', '.uf-switcher', '.uf-input input',
        '.uf-select-trigger', '.uf-tabs-tab', '.uf-radio [data-part="item"]', '.uf-toggle-item', '.uf-slider__track',
      ]
      const errors = samples.flatMap(selector => {
        const actual = row.querySelector(selector)?.getBoundingClientRect().height
        return actual === expected ? [] : [{ selector, expected, actual }]
      })
      const innerButton = row.querySelector('.uf-tile .uf-button')!.getBoundingClientRect()
      const actionSize = expected - 2 * (1 + Math.min(3, Math.max(0, (expected - 20) / 2 - 1)))
      if (innerButton.height !== actionSize || innerButton.width !== actionSize)
        errors.push({ selector: '.uf-tile .uf-button', expected: actionSize, actual: innerButton.height })
      const button = row.querySelector('.uf-button')!
      const outer = button.parentElement!.getBoundingClientRect().height
      if (outer !== expected + 2) errors.push({ selector: '.uf-membrane', expected: expected + 2, actual: outer })
      const pad = Number.parseFloat(getComputedStyle(button).paddingTop)
      if (pad !== (expected - 20) / 2) errors.push({ selector: '.uf-button padding', expected: (expected - 20) / 2, actual: pad })
      const textInset = (expected - 20) / 2 + 4
      const tileInset = (expected - actionSize) / 2 - 1 + 2
      for (const [selector, inset] of [
        ['.uf-button:not([data-icon-only])', textInset], ['.uf-text[data-inset="control"]', textInset],
        ['.uf-input input', textInset], ['.uf-field__label', textInset + 1], ['.uf-tile', tileInset],
      ] as const) {
        const style = getComputedStyle(row.querySelector(selector)!)
        for (const side of ['paddingInlineStart', 'paddingInlineEnd'] as const) {
          const actual = Number.parseFloat(style[side])
          if (actual !== inset) errors.push({ selector: `${selector} ${side}`, expected: inset, actual })
        }
      }
      return errors
    }))
    expect(mismatches, theme).toEqual([])
  }
  await page.getByRole('button', { name: 'Actions' }).click()
  await expect(page.getByRole('menuitem').first()).toHaveCSS('height', '36px')
  await page.keyboard.press('Escape')
  await rows.last().locator('.uf-select-trigger').click()
  await expect(page.getByRole('option').first()).toHaveCSS('height', '64px')
})
