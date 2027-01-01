import { expect, test, type Page } from './test'
import { axe, hooks, open } from './helpers'
import type { Hooks } from './fixtures/menu.fixture'

const { renderMenu: render } = hooks<Hooks>()
const errors = new WeakMap<Page, string[]>()
test.beforeEach(async ({ page }) => {
  errors.set(page, [])
  page.on('pageerror', (error) => errors.get(page)!.push(error.message))
  await open(page, 'menu')
})
test.afterEach(async ({ page }) => expect(errors.get(page)).toEqual([]))

const menu = (page: Page) => page.getByRole('menu')
const item = (page: Page, name: string) =>
  menu(page).getByRole('menuitem', { name, exact: true })
const box = async (page: Page, selector: string) =>
  (await page.locator(selector).boundingBox())!
// Geometry and contrast assertions are about the resting state. Motion itself
// is sampled independently below, including the first frame after a flip.
async function settle(page: Page) {
  await page.locator('.uf-menu-content').evaluateAll(nodes =>
    Promise.allSettled(nodes.flatMap(node => node.getAnimations().map(motion => motion.finished))))
}

/** The surface's box once it has been placed (it starts off-screen). */
const surfaceBox = async (page: Page) => {
  await expect(page.locator('.uf-menu-content')).not.toHaveCSS('top', '-9999px')
  await settle(page)
  return box(page, '.uf-menu-content')
}
const events = (page: Page) =>
  page.evaluate(() => (window as unknown as { menuEvents: unknown[] }).menuEvents)

test('a click menu opens below its trigger and flips above it at the bottom edge of the viewport', { tag: ['@layout'] }, async ({
  page,
}) => {
  await render(page, { align: 'start' })
  await page.locator('#trigger').click()
  const trigger = await box(page, '#trigger')
  let surface = await surfaceBox(page)
  expect(surface.y).toBeGreaterThanOrEqual(trigger.y + trigger.height)
  expect(Math.abs(surface.x - trigger.x)).toBeLessThanOrEqual(1)
  await page.keyboard.press('Escape')
  await render(page, { align: 'start' }, { bottom: true })
  await page.locator('#trigger').click()
  const low = await box(page, '#trigger')
  await expect(page.locator('.uf-menu-content')).toHaveAttribute('data-side', 'top')
  surface = await surfaceBox(page)
  expect(surface.y + surface.height).toBeLessThanOrEqual(low.y + 1)
  expect(surface.y).toBeGreaterThanOrEqual(0)
})

test('a short menu keeps a 160px visible floor independent of the trigger and root font', { tag: ['@layout'] }, async ({ page }) => {
  await render(page, { surface: 'popover' })
  await page.evaluate(() => {
    document.documentElement.style.fontSize = '12px'
    document.getElementById('trigger')!.style.width = '300px'
  })
  await page.locator('#trigger').click()
  const panel = page.locator('.uf-menu-contentPanel')
  await expect(panel).toHaveCSS('width', '160px')
  await item(page, 'Copy').evaluate(node => { node.textContent = 'A much longer menu item that must fit on one line' })
  await expect.poll(async () => (await panel.boundingBox())!.width).toBeGreaterThan(200)
})

test('a top menu can take the trigger width and stay above it', { tag: ['@layout'] }, async ({ page }) => {
  await render(page, { side: 'top', align: 'start', matchTriggerWidth: true, sideOffset: 4 }, { bottom: true })
  await page.locator('#trigger').evaluate(node => { node.style.width = '280px' })
  await page.locator('#trigger').click()
  const trigger = await box(page, '#trigger')
  const surface = await surfaceBox(page)
  await expect(page.locator('.uf-menu-content')).toHaveAttribute('data-side', 'top')
  expect(Math.abs(surface.width - trigger.width)).toBeLessThanOrEqual(1)
  expect(surface.y + surface.height).toBeLessThanOrEqual(trigger.y - 3)
  expect(surface.height).toBeGreaterThan(40)
  await page.locator('#trigger').evaluate(node => { node.style.width = '220px' })
  await expect.poll(async () => Math.abs((await surfaceBox(page)).width - 220)).toBeLessThanOrEqual(1)
})

test('a top menu can take the attachment panel width instead of the trigger', { tag: ['@layout'] }, async ({ page }) => {
  await render(page, {
    side: 'top', align: 'start', matchTriggerWidth: true, sideOffset: 4,
    attachmentSelector: '#attachment',
  }, { attachment: { left: 24, width: 320, top: 520 } })
  await page.locator('#trigger').evaluate(node => { node.style.width = '180px' })
  await page.locator('#trigger').click()
  const panel = await box(page, '#attachment')
  const trigger = await box(page, '#trigger')
  const surface = await surfaceBox(page)
  const inset = trigger.x - panel.x
  expect(inset).toBeGreaterThan(8)
  expect(Math.abs(surface.x - trigger.x)).toBeLessThanOrEqual(1)
  expect(Math.abs((panel.x + panel.width - (surface.x + surface.width)) - inset)).toBeLessThanOrEqual(1)
  expect(Math.abs(surface.width - (panel.width - inset * 2))).toBeLessThanOrEqual(1)
  expect(surface.width).toBeGreaterThan(trigger.width + 8)
  expect(surface.y + surface.height).toBeLessThanOrEqual(trigger.y + 1)
})

test('a submenu shares the parent border line and aligns its first option with the selector', { tag: ['@layout'] }, async ({ page }) => {
  const submenuItems = {
    align: 'start' as const,
    items: [
      { value: 'copy', label: 'Copy' },
      { type: 'submenu' as const, value: 'help', label: 'Help', textValue: 'Help', items: [
        { value: 'report', label: 'Report' },
        { value: 'docs', label: 'Docs' },
      ] },
    ],
  }
  const measure = () => page.evaluate(() => {
    const parentNode = document.querySelector<HTMLElement>('.uf-menu-content:not([data-submenu]) .uf-menu-contentPanel')!
    const panelNode = document.querySelector<HTMLElement>('[data-submenu] .uf-menu-contentPanel')!
    const parent = parentNode.getBoundingClientRect()
    const panel = panelNode.getBoundingClientRect()
    const option = document.querySelector('[data-submenu] [role="menuitem"]')!.getBoundingClientRect()
    const trigger = document.querySelector('[data-value="help"]')!.getBoundingClientRect()
    const style = getComputedStyle(parentNode)
    const paint = getComputedStyle(parentNode, '::before')
    const border = Number.parseFloat(style.borderRightWidth)
    const paintedBorder = Number.parseFloat(paint.borderRightWidth)
    const spread = [...paint.boxShadow.matchAll(/-?\d*\.?\d+px/g)].map((match) => Number.parseFloat(match[0]))
    const stroke = border > 0 ? border : paintedBorder > 0 ? paintedBorder : spread[3] ?? 0
    return {
      stroke,
      border,
      borderDelta: Math.abs(panel.left - (parent.right - stroke)),
      optionDelta: Math.abs(option.top - trigger.top),
      panelAboveTrigger: panel.top < trigger.top - 1,
    }
  })

  await render(page, submenuItems)
  await page.locator('#trigger').click()
  await item(page, 'Help').hover()
  await expect(page.locator('[data-submenu]')).toBeVisible()
  await expect(page.locator('[data-submenu]')).not.toHaveCSS('top', '-9999px')
  await settle(page)
  const native = await measure()
  expect(native.stroke).toBeGreaterThan(0)
  expect(native.borderDelta).toBeLessThanOrEqual(1)
  expect(native.optionDelta).toBeLessThanOrEqual(1)
  expect(native.panelAboveTrigger).toBe(true)

  await page.keyboard.press('Escape')
  await page.keyboard.press('Escape')
  await expect(page.getByRole('menu')).toHaveCount(0)
  await page.locator('html').evaluate((node) => node.setAttribute('data-uf-surface-geometry', 'stable'))
  await render(page, submenuItems)
  await page.locator('#trigger').click()
  await item(page, 'Help').hover()
  await expect(page.locator('[data-submenu]')).toBeVisible()
  await expect(page.locator('[data-submenu]')).not.toHaveCSS('top', '-9999px')
  await settle(page)
  const stable = await measure()
  expect(stable.border).toBe(0)
  expect(stable.stroke).toBeGreaterThan(0)
  expect(stable.borderDelta).toBeLessThanOrEqual(1)
  expect(stable.optionDelta).toBeLessThanOrEqual(1)
  expect(stable.panelAboveTrigger).toBe(true)
})

test('side places a click menu beside its trigger', { tag: ['@layout'] }, async ({ page }) => {
  await render(page, { side: 'right', align: 'start', sideOffset: 8 })
  await page.locator('#trigger').click()
  const trigger = await box(page, '#trigger')
  const surface = await surfaceBox(page)
  expect(Math.abs(surface.x - (trigger.x + trigger.width) - 8)).toBeLessThanOrEqual(1)
  expect(Math.abs(surface.y - trigger.y)).toBeLessThanOrEqual(1)
})

test('a context menu opens at the pointer and flips above it near the bottom edge', { tag: ['@layout', '@pointer'] }, async ({
  page,
}) => {
  await render(page, { openOn: 'context' })
  const canvas = await box(page, '#canvas')
  await page.mouse.click(canvas.x + 120, canvas.y + 60, { button: 'right' })
  await expect(menu(page)).toBeVisible()
  let surface = await surfaceBox(page)
  expect(Math.abs(surface.x - (canvas.x + 120))).toBeLessThanOrEqual(1)
  expect(Math.abs(surface.y - (canvas.y + 60))).toBeLessThanOrEqual(1)
  // Another right-click closes the menu with its press and opens it at the new point, keyboard in it.
  await page.mouse.click(canvas.x + 200, canvas.y + 20, { button: 'right' })
  await expect
    .poll(async () => Math.abs((await box(page, '.uf-menu-content')).x - canvas.x - 200) <= 1)
    .toBe(true)
  await expect(menu(page)).toBeFocused()
  expect(await events(page)).toEqual([
    { type: 'open', open: true },
    { type: 'open', open: false },
    { type: 'open', open: true },
  ])
  await page.keyboard.press('ArrowDown')
  await expect(item(page, 'Copy')).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(menu(page)).toHaveCount(0)
  await render(page, { openOn: 'context' }, { bottom: true })
  const low = await box(page, '#canvas')
  const y = low.y + low.height - 10
  await page.mouse.click(low.x + 40, y, { button: 'right' })
  await expect(page.locator('.uf-menu-content')).toHaveAttribute('data-side', 'top')
  surface = await surfaceBox(page)
  expect(Math.abs(surface.y + surface.height - y)).toBeLessThanOrEqual(1)
})

test('a context menu without room right of the pointer opens left of it instead of covering it', { tag: ['@layout', '@pointer'] }, async ({
  page,
}) => {
  await render(page, { openOn: 'context' }, { right: true })
  const canvas = await box(page, '#canvas')
  const x = canvas.x + canvas.width - 10
  await page.mouse.click(x, canvas.y + 60, { button: 'right' })
  const surface = await surfaceBox(page)
  expect(Math.abs(surface.x + surface.width - x)).toBeLessThanOrEqual(1)
  expect(Math.abs(surface.y - (canvas.y + 60))).toBeLessThanOrEqual(1)
})

test('a press in the context area outside the menu closes it, as any outside press does', { tag: ['@pointer'] }, async ({
  page,
}) => {
  await render(page, { openOn: 'context' })
  const canvas = await box(page, '#canvas')
  await page.mouse.click(canvas.x + 120, canvas.y + 60, { button: 'right' })
  await expect(menu(page)).toBeVisible()
  // Left of the menu, inside the area.
  await page.mouse.click(canvas.x + 20, canvas.y + 200)
  await expect(menu(page)).toHaveCount(0)
  expect(await events(page)).toEqual([
    { type: 'open', open: true },
    { type: 'open', open: false },
  ])
})

test('a link item follows its href; with a modifier key the browser opens it elsewhere and the page stays', { tag: ['@native'] }, async ({
  page,
  context,
  browserName,
}) => {
  await render(page)
  await page.locator('#trigger').click()
  const popup = browserName === 'webkit' ? null : context.waitForEvent('page')
  await item(page, 'Documentation').click({ modifiers: ['ControlOrMeta'] })
  if (popup) expect((await popup).url()).toMatch(/#docs$/)
  expect(new URL(page.url()).hash).toBe('')
  await expect(menu(page)).toHaveCount(0)
  expect(await events(page)).toEqual([
    { type: 'open', open: true },
    { type: 'select', value: 'docs', modified: true },
    { type: 'open', open: false },
  ])
  // Enter on the focused link follows it in this page.
  await page.locator('#trigger').focus()
  await page.keyboard.press('End')
  await page.keyboard.press('ArrowUp')
  await expect(item(page, 'Documentation')).toBeFocused()
  await page.keyboard.press('Enter')
  await expect.poll(() => new URL(page.url()).hash).toBe('#docs')
})

test('keyboard: arrows skip disabled items, letters find labels, Escape returns focus to the trigger', { tag: ['@focus'] }, async ({
  page,
}) => {
  await render(page)
  await page.locator('#trigger').focus()
  await page.keyboard.press('ArrowDown')
  await expect(item(page, 'Copy')).toBeFocused()
  await page.keyboard.press('ArrowDown')
  await expect(item(page, 'Print')).toBeFocused()
  await page.keyboard.press('p')
  await expect(item(page, 'Preview')).toBeFocused()
  // The same letter again cycles through the items starting with it, skipping disabled Paste.
  await page.keyboard.press('p')
  await expect(item(page, 'Print')).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(menu(page)).toHaveCount(0)
  await expect(page.locator('#trigger')).toBeFocused()
})

test('Tab closes the menu and moves focus past the trigger; Shift+Tab before it', { tag: ['@focus'] }, async ({
  page,
}) => {
  await render(page)
  await page.locator('#trigger').focus()
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('Tab')
  await expect(menu(page)).toHaveCount(0)
  await expect(page.locator('#after')).toBeFocused()
  await page.locator('#trigger').focus()
  await page.keyboard.press('ArrowUp')
  await expect(item(page, 'Delete')).toBeFocused()
  await page.keyboard.press('Shift+Tab')
  await expect(menu(page)).toHaveCount(0)
  await expect(page.locator('#before')).toBeFocused()
})

test('a pointer open focuses the menu without highlighting; hover highlights and the keyboard continues from it', { tag: ['@pointer', '@focus'] }, async ({
  page,
}) => {
  await render(page)
  await page.locator('#trigger').click()
  await expect(menu(page)).toBeFocused()
  await expect(menu(page).locator('[data-highlighted]')).toHaveCount(0)
  // Letters typed on the list and then on the items form one search.
  await page.keyboard.type('pre')
  await expect(item(page, 'Preview')).toBeFocused()
  await item(page, 'Print').hover()
  await expect(item(page, 'Print')).toHaveAttribute('data-highlighted')
  await page.keyboard.press('ArrowDown')
  await expect(item(page, 'Preview')).toBeFocused()
  await expect(menu(page).locator('[data-highlighted]')).toHaveCount(1)
})

test('an outside press closes the menu through the layer stack and the pressed control keeps focus', { tag: ['@pointer', '@focus'] }, async ({
  page,
}) => {
  await render(page)
  await page.locator('#trigger').click()
  await expect(menu(page)).toBeVisible()
  await page.locator('#before').click()
  await expect(menu(page)).toHaveCount(0)
  await expect(page.locator('#before')).toBeFocused()
  expect((await events(page)).at(-1)).toEqual({ type: 'open', open: false })
})

test('menus and sheets paint the same solid surface and only sheets dim the page', { tag: ['@css'] }, async ({ page }) => {
  for (const surface of ['popover', 'sheet'] as const) {
    await render(page, { surface })
    await page.locator('#trigger').click()
    const backdrop = page.locator('.uf-responsive-overlay-backdrop')
    if (surface === 'sheet') {
      await expect(backdrop).toHaveCSS('background-color', 'rgba(0, 0, 0, 0.6)')
      await expect(backdrop).toHaveCSS('backdrop-filter', 'none')
    } else {
      await expect(backdrop).toHaveCount(0)
    }
    const panel = page.locator('.uf-menu-contentPanel')
    await expect(panel).toHaveCSS('opacity', '1')
    for (const theme of ['dark', 'light']) {
      await page.evaluate((theme) => { document.documentElement.dataset.theme = theme }, theme)
      // Sample the painted top padding away from text, borders and rounded corners.
      const png = await panel.screenshot()
      const pixel = await page.evaluate(async (data) => {
        const image = new Image()
        image.src = 'data:image/png;base64,' + data
        await image.decode()
        const ctx = document.createElement('canvas').getContext('2d')!
        ctx.drawImage(image, -Math.floor(image.width / 2), -2)
        return [...ctx.getImageData(0, 0, 1, 1).data]
      }, png.toString('base64'))
      expect(pixel).toEqual(theme === 'dark' ? [26, 26, 26, 255] : [255, 255, 255, 255])
    }
    await page.keyboard.press('Escape')
    await expect(menu(page)).toHaveCount(0)
  }
})

test('a pointer open shows no focus ring around the menu list, in a popover or a sheet', { tag: ['@css', '@focus'] }, async ({
  page,
}) => {
  for (const surface of ['popover', 'sheet'] as const) {
    await render(page, { surface })
    await page.locator('#trigger').click()
    await expect(menu(page)).toBeFocused()
    await expect(menu(page)).toHaveCSS('outline-style', 'none')
    await page.keyboard.press('Escape')
    await expect(menu(page)).toHaveCount(0)
  }
})

for (const theme of ['light', 'dark']) {
  test(`a destructive item's label takes the destructive color a host palette supplies in ${theme}`, { tag: ['@css'] }, async ({
    page,
  }) => {
    // The authored monochrome palette aliases destructive to the foreground in light mode.
    await page.evaluate((theme) => {
      document.documentElement.dataset.theme = theme
      document.documentElement.style.setProperty('--uf-color-destructive', 'rgb(184, 32, 48)')
    }, theme)
    await render(page)
    await page.locator('#trigger').click()
    const label = (name: string) =>
      item(page, name)
        .locator('.uf-menu-itemLabel')
        .evaluate((node) => getComputedStyle(node).color)
    expect(await label('Delete')).toBe('rgb(184, 32, 48)')
    expect(await label('Print')).not.toBe('rgb(184, 32, 48)')
  })
}

test('the open menu, its groups and checkbox items pass axe', { tag: ['@a11y'] }, async ({ page }) => {
  await render(page, { 'aria-label': 'Canvas actions' })
  await page.locator('#trigger').click()
  await expect(menu(page)).toBeVisible()
  await expect(page.locator('.uf-menu-content')).toHaveCSS('opacity', '1')
  await settle(page)
  expect(await axe(page, '.uf-menu-content')).toEqual([])
  await expect(menu(page).getByRole('group', { name: 'View' })).toBeVisible()
  await expect(menu(page).getByRole('menuitemcheckbox', { name: 'Snap to grid' })).toBeChecked()
})

test('a flyout travels away from its actual anchor edge on the panel curve', { tag: ['@layout', '@css'] }, async ({ page }) => {
  for (const bottom of [false, true]) {
    await render(page, { side: 'bottom', surface: 'popover' }, { bottom })
    await page.locator('#trigger').click()
    const flyout = page.locator('.uf-menu-content')
    await expect(flyout).toHaveAttribute('data-side', bottom ? 'top' : 'bottom')
    await page.waitForFunction(() => document.querySelector('.uf-menu-content')?.getAnimations().length)
    const sample = await flyout.evaluate(node => {
      const motion = node.getAnimations()[0]
      motion.pause()
      motion.currentTime = 0
      const style = getComputedStyle(node)
      const start = parseFloat(style.translate.split(' ')[1])
      motion.currentTime = 50
      const progress = Number(style.opacity)
      const distance = parseFloat(style.translate.split(' ')[1])
      motion.finish()
      return { start, distance, progress }
    })
    expect(Math.sign(sample.start)).toBe(bottom ? 1 : -1)
    expect(sample.progress).toBeGreaterThan(0.5)
    expect(sample.progress).toBeLessThan(0.7)
    expect(sample.distance / sample.start).toBeCloseTo(1 - sample.progress)
    await page.keyboard.press('Escape')
    await expect(page.getByRole('menu')).toHaveCount(0)
    await expect(flyout).toHaveAttribute('inert')
    await expect(flyout).toHaveCount(0)
  }
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.locator('#trigger').click()
  expect(await page.locator('.uf-menu-content').evaluate(node => node.getAnimations().length)).toBe(0)
  await page.keyboard.press('Escape')
  expect(await page.locator('.uf-menu-content').count()).toBe(0)
})
