import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'

async function expectAccessible(page: Page) {
  const { violations } = await new AxeBuilder({ page }).analyze()
  expect(violations.map((violation) => `${violation.id}: ${violation.help}`)).toEqual([])
}

test('a child takes a whole lesson, and the stars are kept', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Hva vil du lære?' })).toBeVisible()
  await expectAccessible(page)
  await page.getByRole('button', { name: 'Start' }).click()

  const heading = page.getByRole('heading', { level: 1 })
  const next = page.getByRole('button', { name: 'Videre' })
  const checked = new Set<string>()
  const seen = new Set<string>()

  // Three words in five exercises.
  for (let step = 0; step < 15; step++) {
    await expect(page.getByRole('progressbar')).toHaveJSProperty('value', step)
    const title = await heading.innerText()

    if (title === 'Et nytt ord') {
      seen.add(await page.locator('main [lang=ta]').innerText())
    } else if (title === 'Hva betyr ordet?') {
      const tamil = await page.locator('main [lang=ta]').innerText()
      await page.getByRole('button', { name: tamil.replace('ta-', 'nb-') }).click()
      await expect(page.getByText('Riktig!')).toBeVisible()
    } else if (title === 'Hvilket ord passer?') {
      const meaning = (await page.getByRole('img', { name: /^nb-/ }).getAttribute('alt')) ?? ''
      await page.getByRole('button', { name: meaning.replace('nb-', 'ta-') }).click()
      await expect(page.getByText('Riktig!')).toBeVisible()
    } else if (title === 'Skriv ordet på tamil') {
      const id = /nb-(\w+)/.exec(await page.locator('section').innerText())?.[1] ?? ''
      for (const letter of `ta-${id}`) {
        await page
          .getByRole('button', { name: letter, exact: true, pressed: false })
          .first()
          .click()
      }
      await page.getByRole('button', { name: 'Sjekk' }).click()
      await expect(page.getByText('Riktig!')).toBeVisible()
    } else {
      expect(title).toBe('Oversett til norsk')
      const tamil = await page.locator('main [lang=ta]').innerText()
      await page.getByRole('button', { name: tamil.replace('ta-', 'nb-') }).click()
      await expect(page.getByText('Riktig!')).toBeVisible()
    }
    if (!checked.has(title)) await expectAccessible(page)
    checked.add(title)
    await next.click()
  }

  await expect(heading).toHaveText('Hurra!')
  await expect(page.getByRole('img', { name: '3 av 3 stjerner' })).toBeVisible()
  await expectAccessible(page)
  expect([...seen].sort()).toEqual(['ta-leaf', 'ta-sun', 'ta-wave'])

  await page.getByRole('button', { name: 'Gå videre' }).click()
  // The elephant walks on to the lesson that has just been opened.
  await expect(page.getByRole('status')).toContainText('Leksjon 2')
  await page.reload()
  await expect(page.getByRole('img', { name: '3 av 3 stjerner' })).toBeVisible()
})

test('the language can be changed and is remembered', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'English' }).click()
  await expect(page.getByRole('heading', { name: 'What do you want to learn?' })).toBeVisible()
  await page.reload()
  await expect(page.getByRole('heading', { name: 'What do you want to learn?' })).toBeVisible()
})

test('an adult finds the picture credits with the keyboard', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Hva vil du lære?' })).toBeVisible()
  const link = page.getByRole('link', { name: 'Bilder og lisenser' })
  for (let i = 0; i < 15 && !(await link.evaluate((el) => el === document.activeElement)); i++) {
    await page.keyboard.press('Tab')
  }
  await expect(link).toBeFocused()
  await page.keyboard.press('Enter')

  await expect(page.getByRole('heading', { level: 1, name: 'Bilder og lisenser' })).toBeFocused()
  await expect(page.getByText('author-sun')).toBeVisible()
  await expect(page.getByText('author-secret')).toHaveCount(0)
  await expect(page.getByRole('link', { name: /^CC BY 4.0/ })).toHaveCount(1)
  await expectAccessible(page)
})

test.describe('deleting the progress', () => {
  const stars = (page: Page, count: number) =>
    page.getByRole('img', { name: `${count} av 3 stjerner` })

  test.beforeEach(async ({ page }) => {
    await page.goto('/')
    await expect(stars(page, 0)).toBeVisible()
    await expect(page.getByRole('button', { name: 'Slett fremgangen' })).toHaveCount(0)
    await page.evaluate(() => {
      const result = { stars: 2, finishedOn: '2026-01-02' }
      localStorage.setItem('languagelearn.progress', JSON.stringify({ 'test-1': result }))
      localStorage.setItem('languagelearn.language', 'nb')
    })
    await page.reload()
    await expect(stars(page, 2)).toBeVisible()
  })

  test('the stars can be deleted, and the language is kept', async ({ page }) => {
    await page.getByRole('button', { name: 'Slett fremgangen' }).click()
    await expectAccessible(page)
    await expect(page.getByRole('dialog', { name: 'Er du sikker?' })).toBeVisible()
    await page.getByRole('button', { name: 'Ja, slett' }).click()

    await expect(page.getByRole('dialog')).toBeHidden()
    await expect(page.getByRole('status')).toHaveText('Fremgangen er slettet.')
    await expect(page.getByRole('heading', { level: 1 })).toBeFocused()
    await expect(stars(page, 0)).toBeVisible()
    await expect(page.getByRole('button', { name: 'Slett fremgangen' })).toHaveCount(0)

    await page.reload()
    await expect(stars(page, 0)).toBeVisible()
    expect(await page.evaluate(() => localStorage.getItem('languagelearn.language'))).toBe('nb')
  })

  test('Cancel and Escape close the dialog and go back to the button', async ({ page }) => {
    const open = page.getByRole('button', { name: 'Slett fremgangen' })
    for (const close of [
      () => page.getByRole('button', { name: 'Avbryt' }).click(),
      () => page.keyboard.press('Escape'),
    ]) {
      await open.click()
      await expect(page.getByRole('button', { name: 'Avbryt' })).toBeFocused()
      await close()
      await expect(page.getByRole('dialog')).toBeHidden()
      await expect(open).toBeFocused()
    }
    await expect(stars(page, 2)).toBeVisible()
  })
})

test('the next lesson opens with two stars', async ({ page }) => {
  await page.goto('/')
  // It can be pressed to hear why, although it is marked as disabled.
  await page.getByRole('button', { name: 'Prøve, Leksjon 2, låst' }).click({ force: true })
  await expect(page.getByRole('status')).toHaveText(
    'Låst! Få 2 stjerner på Prøve, Leksjon 1, først.',
  )
  await expect(page).toHaveURL('/')
  await expectAccessible(page)

  for (const [stars, name] of [
    [1, 'Prøve, Leksjon 2, låst'],
    [2, 'Prøve, Leksjon 2'],
  ] as const) {
    await page.evaluate((stars) => {
      const result = { stars, finishedOn: '2026-01-02' }
      localStorage.setItem('languagelearn.progress', JSON.stringify({ 'test-1': result }))
    }, stars)
    await page.reload()
    await expect(page.getByRole('button', { name, exact: true })).toBeVisible()
  }
  await page.getByRole('button', { name: 'Start' }).click()
  await expect(page).toHaveURL('/lessons/test-2')
})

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
