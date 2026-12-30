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
  await page.getByRole('link', { name: /Leksjon 1/ }).click()

  const heading = page.getByRole('heading', { level: 1 })
  const next = page.getByRole('button', { name: 'Videre' })
  const checked = new Set<string>()
  const seen = new Set<string>()

  // Three words in five exercises.
  for (let step = 0; step < 15; step++) {
    await expect(page.getByRole('progressbar')).toHaveJSProperty('value', step)
    const title = await heading.innerText()

    if (title === 'Et nytt ord') {
      seen.add(await page.locator('[lang=ta]').innerText())
    } else if (title === 'Hva betyr ordet?') {
      const tamil = await page.locator('[lang=ta]').innerText()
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
      const tamil = await page.locator('[lang=ta]').innerText()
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

  await page.getByRole('button', { name: 'Ferdig' }).click()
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
  for (let i = 0; i < 10 && !(await link.evaluate((el) => el === document.activeElement)); i++) {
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

  /** Reads "7 × 8" from the dialog and works it out, as an adult would. */
  async function solve(page: Page) {
    const question = await page.getByRole('dialog').innerText()
    const [, a, b] = /(\d) × (\d)/.exec(question) ?? []
    return Number(a) * Number(b)
  }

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

  test('an adult can delete the stars, and the language is kept', async ({ page }) => {
    await page.getByRole('button', { name: 'Slett fremgangen' }).click()
    await expectAccessible(page)
    await page.getByRole('textbox').fill(String(await solve(page)))
    await page.keyboard.press('Enter')

    await expect(page.getByRole('dialog')).toBeHidden()
    await expect(page.getByRole('status')).toHaveText('Fremgangen er slettet.')
    await expect(page.getByRole('heading', { level: 1 })).toBeFocused()
    await expect(stars(page, 0)).toBeVisible()
    await expect(page.getByRole('button', { name: 'Slett fremgangen' })).toHaveCount(0)

    await page.reload()
    await expect(stars(page, 0)).toBeVisible()
    expect(await page.evaluate(() => localStorage.getItem('languagelearn.language'))).toBe('nb')
  })

  test('a wrong or empty answer deletes nothing', async ({ page }) => {
    await page.getByRole('button', { name: 'Slett fremgangen' }).click()
    const confirm = page.getByRole('dialog').getByRole('button', { name: 'Slett' })
    await confirm.click()
    await expect(page.getByRole('alert')).toHaveText(/^Det var ikke riktig. Prøv \d × \d.$/)
    const firstAlert = await page.getByRole('alert').elementHandle()
    await page.getByRole('textbox').fill('1')
    await confirm.click()

    // A screen reader only reads a new alert, and it must hold the question that is now asked.
    await expect.poll(() => firstAlert.evaluate((alert) => alert.isConnected)).toBe(false)
    const asked = /\d × \d/.exec(await page.locator('label').innerText())?.[0] ?? 'no question'
    await expect(page.getByRole('alert')).toContainText(asked)

    await expect(page.getByRole('textbox')).toBeFocused()
    await expect(page.getByRole('textbox')).toHaveValue('')
    await expectAccessible(page)
    await page.reload()
    await expect(stars(page, 2)).toBeVisible()
  })

  test('Cancel and Escape close the dialog and go back to the button', async ({ page }) => {
    const open = page.getByRole('button', { name: 'Slett fremgangen' })
    for (const close of [
      () => page.getByRole('button', { name: 'Avbryt' }).click(),
      () => page.keyboard.press('Escape'),
    ]) {
      await open.click()
      await expect(page.getByRole('textbox')).toBeFocused()
      await close()
      await expect(page.getByRole('dialog')).toBeHidden()
      await expect(open).toBeFocused()
    }
    await expect(stars(page, 2)).toBeVisible()
  })
})
