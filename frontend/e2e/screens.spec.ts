import { expect, test } from '@playwright/test'
import { answer } from './helpers'

// These tests choose their own screen size, so they run once in each browser.

for (const [width, height] of [
  [360, 740],
  [844, 390],
  [820, 1180],
  [1280, 720],
  [1920, 950],
] as const) {
  test(`the map fits a screen of ${width} x ${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height })
    await page.goto('/')
    await expect(page.getByRole('button', { name: 'Start' })).toBeInViewport()
    await expect(page.getByRole('button', { name: 'Prøve, Leksjon 1' })).toBeInViewport()
    await expect(page.getByRole('link', { name: 'Skrive' })).toBeInViewport({ ratio: 1 })
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      width,
    )
  })
}

test('the elephant stays in view when the screen is turned', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 })
  await page.goto('/')
  await page.evaluate(() => {
    const result = { stars: 2, finishedOn: '2026-01-02' }
    localStorage.setItem('languagelearn.progress', JSON.stringify({ 'test-1': result }))
  })
  await page.reload()
  await expect(page.getByRole('status')).toContainText('Leksjon 2')

  await page.setViewportSize({ width: 360, height: 420 })
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(100)
  await expect(page.getByRole('button', { name: 'Prøve, Leksjon 2' })).toBeInViewport()
})

for (const [width, height] of [
  [360, 740],
  [820, 1180],
  [1280, 720],
  [1920, 950],
] as const) {
  test(`all pictures in a lesson are equally large at ${width} x ${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height })
    await page.goto('/read/lessons/test-1')
    const sizes = new Set<string>()
    for (let step = 0; step < 15; step++) {
      await expect(page.getByRole('progressbar')).toHaveJSProperty('value', step)
      const screen = await page.evaluate(() => ({
        pictures: [...document.querySelectorAll('img[src*="/media/"]')].map((picture) => {
          const { width, height } = picture.getBoundingClientRect()
          return `${Math.round(width)} x ${Math.round(height)}`
        }),
        width: document.documentElement.scrollWidth,
        height: document.documentElement.scrollHeight,
      }))
      screen.pictures.forEach((size) => sizes.add(size))
      const title = await page.getByRole('heading', { level: 1 }).innerText()
      // Everything is on the screen, without scrolling.
      expect(screen.width, title).toBeLessThanOrEqual(width)
      expect(screen.height, title).toBeLessThanOrEqual(height)
      await answer(page, title)
      await expect(page.getByRole('button', { name: 'Videre' })).toBeInViewport({ ratio: 1 })
      await page.getByRole('button', { name: 'Videre' }).click()
    }
    expect([...sizes]).toHaveLength(1)
  })
}

test('a long word stays inside the speech bubble on a phone', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 })
  // As wide as the longest real words.
  await page.route('/api/lessons/test-1', async (route) => {
    const response = await route.fetch()
    await route.fulfill({
      response,
      body: (await response.text()).replaceAll('ta-sun', 'sunnywaterfall'),
    })
  })
  await page.goto('/read/lessons/test-1')

  for (const title of ['Et nytt ord', 'Hva betyr ordet?']) {
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(title)
    const word = page.getByText('sunnywaterfall')
    const space = await word.evaluate((element) => {
      const range = document.createRange()
      range.selectNodeContents(element)
      const text = range.getBoundingClientRect()
      const bubble = element.closest('[class*="speech"]')?.getBoundingClientRect()
      return bubble && Math.min(text.left - bubble.left, bubble.right - text.right)
    })
    expect(space, title).toBeGreaterThan(3)
    if (title === 'Et nytt ord') await page.getByRole('button', { name: 'Videre' }).click()
  }
})

for (const path of [
  '/read',
  '/write',
  '/read/lessons/test-1',
  '/read/lessons/nope',
  '/credits',
  '/nope',
]) {
  test(`${path} does not scroll sideways on a small phone`, async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 })
    await page.goto(path)
    await expect(page.locator('main')).not.toContainText('Laster')
    await expect(page.locator('main')).not.toBeEmpty()
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360)
  })
}
