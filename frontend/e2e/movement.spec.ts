import { expect, test, type Page } from '@playwright/test'
import { STEPS, answer, expectAccessible } from './helpers'

/** Movement that never ends by itself. */
function endless(page: Page) {
  return page.evaluate(
    () =>
      document
        .getAnimations()
        .filter(
          (animation) =>
            animation.playState === 'running' &&
            animation.effect?.getComputedTiming().iterations === Infinity,
        ).length,
  )
}

for (const [name, path] of [
  ['front page', '/'],
  ['map', '/read'],
] as const) {
  test(`the ${name} moves until the child stops it, and stays stopped`, async ({ page }) => {
    await page.goto(path)
    await expect.poll(() => endless(page)).toBeGreaterThan(5)

    await page.getByRole('button', { name: 'Stopp bevegelsene' }).click()
    await expect.poll(() => endless(page)).toBe(0)
    // The choice is the same everywhere.
    await page.goto(path === '/' ? '/read' : '/')
    await expect(page.getByRole('button', { name: 'Start bevegelsene' })).toBeVisible()
    expect(await endless(page)).toBe(0)

    await page.getByRole('button', { name: 'Start bevegelsene' }).click()
    await expect.poll(() => endless(page)).toBeGreaterThan(5)
  })
}

test('nothing moves for those who asked their device for less motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  for (const [path, button] of [
    ['/', 'Elefanten: se hva som skjer'],
    ['/read', 'Prøve: se hva som skjer'],
  ] as const) {
    await page.goto(path)
    await page.getByRole('button', { name: button }).click()
    expect(await page.evaluate(() => document.getAnimations().length)).toBe(0)
    await expect(page.getByRole('button', { name: 'Stopp bevegelsene' })).toBeHidden()
  }
})

test('a lesson has no movement that goes on and on', async ({ page }) => {
  await page.goto('/read/lessons/test-1')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Hva betyr ordet?')
  expect(await endless(page)).toBe(0)
})

test('a place on the map reacts, and can do it again', async ({ page }) => {
  await page.goto('/read')
  const place = page.getByRole('button', { name: 'Prøve: se hva som skjer' })
  for (let i = 0; i < 2; i++) {
    await place.click()
    await expect(place).toHaveAttribute('data-playing', 'true')
    await expect(place).toHaveAttribute('data-playing', 'false')
  }
  await expect(page).toHaveURL('/read')
})

test('the next lesson opens in front of the child, but only once', async ({ page }) => {
  await page.goto('/read/lessons/test-1')
  for (let step = 0; step < STEPS; step++) {
    await expect(page.getByRole('progressbar')).toHaveJSProperty('value', step)
    await answer(page, await page.getByRole('heading', { level: 1 }).innerText())
    await page.getByRole('button', { name: 'Videre' }).click()
  }
  await page.getByRole('button', { name: 'Gå videre' }).click()

  const opened = page.getByRole('button', { name: 'Prøve, Leksjon 2', exact: true })
  await expect(page.locator('[data-opening]')).toBeInViewport({ ratio: 1 })
  const bar = (await page.getByRole('status').locator('..').boundingBox())?.y ?? 0
  await expect
    .poll(async () => {
      const box = await page.locator('[data-opening]').boundingBox()
      return box && box.y + box.height
    })
    .toBeLessThan(bar)
  await expect(page.getByRole('status')).toContainText('Ny leksjon!')
  await expect(opened).toBeInViewport()
  await expectAccessible(page)

  await page.reload()
  await expect(page.getByRole('status')).toContainText('Leksjon 2')
  await expect(page.getByRole('status')).not.toContainText('Ny leksjon!')
  await expect(page.locator('[data-opening]')).toHaveCount(0)
})

test('turning the phone shows the elephant, and not a lesson that opened earlier', async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 420 })
  await page.goto('/read')
  await page.evaluate(() => {
    const result = { stars: 2, finishedOn: '2026-01-02' }
    localStorage.setItem('languagelearn.progress', JSON.stringify({ 'test-1': result }))
    // What the app leaves in the history when the child comes from a lesson.
    history.replaceState({ usr: { from: 'test-1', opened: true }, key: 'test', idx: 0 }, '')
  })
  await page.reload()
  const second = page.getByRole('button', { name: 'Prøve, Leksjon 2', exact: true })
  await expect(second).toHaveAttribute('aria-current', 'step')
  const first = page.getByRole('button', { name: 'Prøve, Leksjon 1' })
  await first.click()
  await expect(first).toHaveAttribute('aria-current', 'step')
  await expect(page.locator('.walking')).toHaveCount(0)

  await page.setViewportSize({ width: 380, height: 420 })
  // Long enough for a smooth scroll to go somewhere else.
  await page.waitForTimeout(800)
  await expect(first).toBeInViewport()
  const { top } = await first.evaluate((button) => button.getBoundingClientRect())
  expect(top).toBeGreaterThan(-20)
})
