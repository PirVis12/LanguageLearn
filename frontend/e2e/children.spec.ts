import { expect, test, type Page } from '@playwright/test'
import { STEPS, answer, expectAccessible } from './helpers'

const stars = (page: Page, count: number) =>
  page.getByRole('img', { name: `${count} av 3 stjerner` })

async function createAccount(page: Page) {
  // The browsers share a database.
  const username = `test-${crypto.randomUUID().slice(0, 13)}`
  await page.goto('/account')
  await page.getByRole('button', { name: 'Lag en konto' }).click()
  await page.getByLabel('Brukernavn').fill(username)
  await page.getByLabel('Passord', { exact: true }).fill('correct horse battery')
  await page.getByRole('button', { name: 'Lag en konto' }).click()
  await expect(page.getByText(username)).toBeVisible()
  return username
}

async function addChild(page: Page, nickname: string, animal: string) {
  await page.getByRole('button', { name: 'Legg til et barn' }).click()
  await page.getByLabel('Kallenavn').fill(nickname)
  await page.getByRole('radio', { name: animal }).check()
  await page.getByRole('button', { name: 'Lagre' }).click()
  await expect(page.getByRole('button', { name: `Endre: ${nickname}` })).toBeVisible()
}

async function takeLesson(page: Page) {
  await page.goto('/read/lessons/test-1')
  for (let step = 0; step < STEPS.read; step++) {
    await expect(page.getByRole('progressbar')).toHaveJSProperty('value', step)
    await answer(page, await page.getByRole('heading', { level: 1 }).innerText())
    await page.getByRole('button', { name: 'Videre' }).click()
  }
  await expect(stars(page, 3)).toBeVisible()
}

test('two children have their own stars, which survive that the browser is emptied', async ({
  page,
  context,
}) => {
  await page.goto('/read')
  await page.evaluate(() => {
    const result = { stars: 2, finishedOn: '2026-01-02' }
    localStorage.setItem('languagelearn.progress', JSON.stringify({ 'test-1': result }))
  })
  const username = await createAccount(page)
  await addChild(page, 'Sunny', 'Ugle')
  await page.getByRole('button', { name: 'Legg til et barn' }).click()
  await expect(page.getByRole('radio', { name: 'Ugle' })).toBeDisabled()
  await expectAccessible(page)
  await page.getByRole('button', { name: 'Avbryt' }).click()
  await expect(page.getByRole('heading', { name: 'Barna' })).toBeFocused()
  await addChild(page, 'Leaf', 'Katt')
  await expectAccessible(page)

  // The stars from before the account go to one of them.
  await page.getByRole('button', { name: 'Sunny', exact: true }).click()
  await expect(page.getByText('Sunny har fått stjernene.')).toBeVisible()
  await expect(page.getByText('Hvem har tjent stjernene?')).toHaveCount(0)

  await page.goto('/read')
  await expect(page.getByRole('heading', { level: 1, name: 'Hvem spiller?' })).toBeFocused()
  await expectAccessible(page)
  await page.getByRole('button', { name: 'Leaf' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toBeFocused()
  await expect(stars(page, 0)).toBeVisible()
  await expectAccessible(page)
  await takeLesson(page)

  await page.goto('/read')
  await page.getByRole('button', { name: 'Leaf spiller. Bytt' }).click()
  await page.getByRole('button', { name: 'Sunny' }).click()
  await expect(stars(page, 2)).toBeVisible()

  // Everything in the browser is gone, as when somebody clears it.
  await context.clearCookies()
  await page.evaluate(() => {
    localStorage.clear()
  })
  await page.goto('/account')
  await page.getByLabel('Brukernavn').fill(username)
  await page.getByLabel('Passord', { exact: true }).fill('correct horse battery')
  await page.getByRole('button', { name: 'Logg inn' }).click()
  await expect(page.getByRole('button', { name: 'Endre: Leaf' })).toBeVisible()
  await page.goto('/read')
  await page.getByRole('button', { name: 'Leaf' }).click()
  await expect(stars(page, 3)).toBeVisible()

  // Deleting affects only the child who plays.
  await page.getByRole('button', { name: 'Slett fremgangen' }).click()
  await expect(page.getByRole('dialog')).toContainText('Stjernene til Leaf')
  await page.getByRole('button', { name: 'Ja, slett' }).click()
  await expect(stars(page, 0)).toBeVisible()
  await page.getByRole('button', { name: 'Leaf spiller. Bytt' }).click()
  await page.getByRole('button', { name: 'Sunny' }).click()
  await expect(stars(page, 2)).toBeVisible()

  await page.goto('/account')
  await page.getByRole('button', { name: 'Fjern: Sunny' }).click()
  await page.getByRole('button', { name: 'Ja, fjern' }).click()
  await expect(page.getByText('Barnet er fjernet.')).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Barna' })).toBeFocused()
  await expect(page.getByRole('button', { name: 'Endre: Sunny' })).toHaveCount(0)
})

test('a child can go on when the stars cannot be saved, and logging out leaves nothing', async ({
  page,
}) => {
  await createAccount(page)
  await addChild(page, 'Sunny', 'Ugle')
  await page.goto('/read')
  await page.getByRole('button', { name: 'Sunny' }).click()
  await expect(stars(page, 0)).toBeVisible()

  // The animal must not push anything out of the screen, or cover the lesson or the Start button.
  const original = page.viewportSize()
  for (const [width, height] of [
    [360, 740],
    [700, 400],
    [820, 1180],
    [1280, 720],
  ] as const) {
    await page.setViewportSize({ width, height })
    const animal = page.getByRole('button', { name: 'Sunny spiller. Bytt' })
    await expect(animal).toBeInViewport({ ratio: 1 })
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThan(width + 1)
    const box = await animal.boundingBox()
    for (const name of ['Prøve, Leksjon 1', 'Start', 'Stopp bevegelsene']) {
      const other = await page.getByRole('button', { name, exact: true }).boundingBox()
      if (!box || !other) throw new Error(`${name} is not on the screen`)
      const apart =
        box.x + box.width <= other.x ||
        other.x + other.width <= box.x ||
        box.y + box.height <= other.y ||
        other.y + other.height <= box.y
      expect(apart, `${name} at ${String(width)} x ${String(height)}`).toBe(true)
    }
  }
  if (original) await page.setViewportSize(original)

  await page.route('/api/children/*/results', (route) => route.abort())
  await takeLesson(page)
  await expect(page.getByText('Stjernene dine er trygge her.')).toBeVisible()
  await expectAccessible(page)
  await page.getByRole('button', { name: 'Gå videre' }).click()
  await expect(page.getByRole('status')).toContainText('Leksjon 2')

  await page.goto('/account')
  await page.getByRole('button', { name: 'Logg ut' }).click()
  await expect(
    page.getByRole('alert').filter({ hasText: 'ikke lagret på kontoen ennå' }),
  ).toBeVisible()
  await page.unroute('/api/children/*/results')
  // Opening the app again sends what is left.
  const sent = page.waitForResponse(
    (response) => response.url().endsWith('/results') && response.request().method() === 'POST',
  )
  await page.goto('/read')
  expect((await sent).status()).toBe(204)

  await page.goto('/account')
  await page.getByRole('button', { name: 'Logg ut' }).click()
  await expect(page.getByRole('heading', { name: 'Logg inn' })).toBeVisible()
  expect(await page.evaluate(() => Object.keys(localStorage).join())).not.toMatch(/child|player/)
  await page.goto('/read')
  await expect(stars(page, 0)).toBeVisible()
})
