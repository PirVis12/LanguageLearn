import { expect, test, type Browser, type Page } from '@playwright/test'
import { LOW_SCREENS, STEPS, answer, expectAccessible, expectFocusInView } from './helpers'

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

/** Somebody else, with their own login. */
async function anotherPerson(browser: Browser, page: Page) {
  const context = await browser.newContext({
    locale: 'nb-NO',
    viewport: page.viewportSize(),
    baseURL: new URL(page.url()).origin,
  })
  return context.newPage()
}

const status = (page: Page, text: string) => page.getByRole('status').filter({ hasText: text })

test('a parent joins with a code, the teacher accepts, and both can end it', async ({
  page: teacher,
  browser,
}) => {
  const username = await createAccount(teacher)
  await teacher.getByRole('link', { name: 'Mine klasserom' }).click()
  await expect(teacher.getByRole('heading', { level: 1, name: 'Mine klasserom' })).toBeFocused()
  await expect(teacher.getByText('Du har ingen klasserom ennå.')).toBeVisible()
  await expectAccessible(teacher)
  await teacher.getByRole('button', { name: 'Lag et klasserom' }).click()
  await teacher.keyboard.press('Enter')
  await expect(teacher.getByRole('alert')).toContainText('1–40 tegn')
  await teacher.getByLabel('Navn på klasserommet').fill('Klasse 1')
  await expectAccessible(teacher)
  await teacher.keyboard.press('Enter')
  await expect(status(teacher, 'Klasserommet er laget.')).toBeVisible()
  await expect(teacher.getByRole('heading', { level: 1 })).toBeFocused()
  const code = await teacher.getByText(/^[A-Z2-9]{4}-[A-Z2-9]{4}$/).innerText()

  const parent = await anotherPerson(browser, teacher)
  await createAccount(parent)
  // There is nobody who can join yet.
  await expect(parent.getByRole('link', { name: 'Mine klasserom' })).toBeVisible()
  await expect(parent.getByRole('button', { name: 'Bli med i et klasserom' })).toHaveCount(0)
  await addChild(parent, 'Sunny', 'Ugle')
  await addChild(parent, 'Leaf', 'Katt')
  await parent.getByRole('button', { name: 'Bli med i et klasserom' }).click()
  await parent.getByLabel('Kode').fill('AAAA-AAAA')
  await parent.keyboard.press('Enter')
  await expect(parent.getByRole('alert').filter({ hasText: 'Ingen klasserom' })).toBeVisible()
  await parent.getByLabel('Kode').fill(code.toLowerCase())
  await parent.keyboard.press('Enter')
  await expect(
    parent.getByText(`Dette er Klasse 1. Læreren har brukernavnet ${username}.`),
  ).toBeVisible()
  await expect(parent.getByText('Læreren får se kallenavnet')).toBeVisible()
  await expectAccessible(parent)
  await parent.getByRole('button', { name: 'Bli med', exact: true }).click()
  await expect(parent.getByRole('alert').filter({ hasText: 'Velg et barn.' })).toBeVisible()
  await parent.getByRole('radio', { name: 'Sunny' }).check()
  await parent.getByRole('button', { name: 'Bli med', exact: true }).click()
  await expect(
    parent.getByText(new RegExp(`^Sunny venter på at læreren ${username}`)),
  ).toBeVisible()
  await expect(parent.getByText(/^Sunny: kallenavnet.* Sunny venter på/)).toBeVisible()

  await teacher.reload()
  await expect(teacher.getByText('Sunny vil bli med')).toBeVisible()
  await expect(teacher.getByText('Leaf')).toHaveCount(0)
  await expectAccessible(teacher)
  await teacher.getByRole('button', { name: 'Godta: Sunny' }).click()
  await expect(status(teacher, 'Sunny er med i klasserommet.')).toBeVisible()

  // The stars of the child, sent in the same way as after a lesson.
  await parent.evaluate(async () => {
    const children = (await (await fetch('/api/children')).json()) as Record<string, unknown>[]
    const id = String(children.find((child) => child.nickname === 'Sunny')?.id)
    const token = /XSRF-TOKEN=([^;]+)/.exec(document.cookie)?.[1] ?? ''
    const answer = await fetch(`/api/children/${id}/results`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-XSRF-TOKEN': token },
      body: JSON.stringify([
        { track: 'write', lessonId: 'test-1', stars: 2, finishedOn: '2026-01-02' },
      ]),
    })
    if (!answer.ok) throw new Error(String(answer.status))
  })
  await teacher.getByRole('link', { name: 'Slik går det: Klasse 1' }).click()
  await expect(teacher.getByRole('heading', { level: 1, name: 'Slik går det' })).toBeFocused()
  await expect(teacher.getByText('0 av 6 stjerner')).toBeVisible()
  await teacher.getByRole('button', { name: 'Skrive' }).press('Enter')
  await expect(teacher.getByText('2 av 6 stjerner')).toBeVisible()
  await expect(teacher.getByText('Klart: 1. Trenger øvelse: 0. Ikke gjort: 0.')).toBeVisible()
  await teacher.locator('summary').focus()
  await teacher.keyboard.press('Enter')
  await expect(teacher.getByRole('img', { name: '2 av 3 stjerner' })).toBeVisible()
  await expectAccessible(teacher)
  expect(
    await teacher.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    ),
  ).toBeLessThanOrEqual(0)
  await teacher.getByRole('link', { name: 'Mine klasserom' }).click()
  await expect(teacher.getByRole('button', { name: 'Fjern: Sunny' })).toBeVisible()

  await parent.reload()
  await expect(
    parent.getByText(new RegExp(`^Sunny er med i Klasse 1. Læreren er ${username}`)),
  ).toBeVisible()
  await expectAccessible(parent)
  await parent.getByRole('button', { name: 'Ta ut: Sunny' }).click()
  await parent.getByRole('button', { name: 'Ja, ta ut' }).click()
  await expect(status(parent, 'Sunny er ikke lenger med')).toBeVisible()
  await expect(parent.getByRole('button', { name: 'Endre: Sunny' })).toBeVisible()

  // The teacher has an old page, and presses a button about a child who is gone.
  await teacher.getByRole('button', { name: 'Fjern: Sunny' }).click()
  await teacher.getByRole('button', { name: 'Ja, fjern' }).click()
  await expect(teacher.getByText('Ingen elever ennå.')).toBeVisible()

  await teacher.getByRole('button', { name: 'Lag ny kode: Klasse 1' }).click()
  await teacher.getByRole('button', { name: 'Ja, lag ny' }).click()
  await expect(status(teacher, 'ny kode')).toBeVisible()
  await expect(teacher.getByText(code)).toHaveCount(0)
  await teacher.getByRole('button', { name: 'Bytt navn: Klasse 1' }).click()
  await teacher.getByLabel('Navn på klasserommet').fill('Klasse 2')
  await teacher.getByRole('button', { name: 'Lagre' }).click()
  await expect(teacher.getByRole('heading', { name: 'Klasse 2' })).toBeVisible()
  await teacher.getByRole('button', { name: 'Slett: Klasse 2' }).click()
  await teacher.getByRole('button', { name: 'Ja, slett' }).click()
  await expect(teacher.getByText('Du har ingen klasserom ennå.')).toBeVisible()
  await parent.context().close()
})

test('the classrooms need login', async ({ page }) => {
  await page.goto('/classrooms')
  await expect(page.getByText('Logg inn for å se klasserommene dine.')).toBeVisible()
  await expectAccessible(page)
  await page.getByRole('button', { name: 'Logg inn' }).click()
  await expect(page).toHaveURL('/account')
})

test('a teacher sees every level as a child, and nothing is saved', async ({ page }) => {
  await createAccount(page)
  await addChild(page, 'Sunny', 'Ugle')
  await page.goto('/read')
  await page.getByRole('button', { name: 'Sunny' }).click()
  const locked = page.getByRole('button', { name: 'Prøve, Leksjon 2, låst' })
  await expect(locked).toBeVisible()

  await page.goto('/preview/read')
  await expect(page.getByText('Du har ingen klasserom ennå.')).toBeVisible()
  await page.getByRole('button', { name: 'Mine klasserom' }).click()
  await page.getByRole('button', { name: 'Lag et klasserom' }).click()
  await page.getByLabel('Navn på klasserommet').fill('Klasse 1')
  await page.keyboard.press('Enter')
  await page.getByRole('link', { name: 'Se som barn' }).click()

  const bar = page.getByText('Forhåndsvisning. Ingen stjerner lagres.')
  const open = page.getByRole('button', { name: 'Prøve, Leksjon 2', exact: true })
  const original = page.viewportSize()
  for (const [width, height] of [
    [360, 740],
    [844, 390],
    [820, 1180],
    [1280, 720],
  ] as const) {
    await page.setViewportSize({ width, height })
    await open.scrollIntoViewIfNeeded()
    await expect(bar).toBeInViewport({ ratio: 1 })
    await expect(page.getByRole('button', { name: 'Start' })).toBeInViewport({ ratio: 1 })
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThan(width + 1)
  }
  // The bar must not hide what gets focus after the page has been scrolled.
  await page.setViewportSize({ width: 844, height: 390 })
  const reading = page.getByRole('link', { name: 'Lese' })
  // Again and again, because the map scrolls to the elephant after a change of size.
  await expect
    .poll(async () => {
      await reading.blur()
      // Under the bar, where the browser would think that it can be seen.
      await reading.evaluate((link) => {
        window.scrollBy(0, link.getBoundingClientRect().top)
      })
      await reading.focus()
      const [link, above] = [await reading.boundingBox(), await page.locator('aside').boundingBox()]
      return link && above ? link.y - (above.y + above.height) : -1
    })
    .toBeGreaterThanOrEqual(0)
  if (original) await page.setViewportSize(original)
  await expectAccessible(page)
  await page.getByRole('link', { name: 'Skrive' }).click()
  await expect(page).toHaveURL('/preview/write')
  await expect(open).toBeVisible()
  await page.getByRole('link', { name: 'Lese' }).click()

  await page.getByRole('button', { name: 'Start' }).click()
  await expect(page).toHaveURL('/preview/read/lessons/test-1')
  for (let step = 0; step < STEPS.read; step++) {
    await expect(page.getByRole('progressbar')).toHaveJSProperty('value', step)
    await expect(bar).toBeInViewport({ ratio: 1 })
    if (step === 0) await expectAccessible(page)
    // The bar takes room from the lesson, but must not push anything out of the screen.
    expect(
      await page.evaluate(() => document.documentElement.scrollHeight - window.innerHeight),
    ).toBeLessThanOrEqual(0)
    await answer(page, await page.getByRole('heading', { level: 1 }).innerText())
    await page.getByRole('button', { name: 'Videre' }).click()
  }
  // The end of the lesson is the same as for a child, although there is nothing to look up.
  await expect(page.getByRole('img', { name: '3 av 3 stjerner' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Hurra!' })).toBeVisible()
  await expect(bar).toBeVisible()
  await page.getByRole('button', { name: 'Gå videre' }).click()
  await expect(page.getByRole('status')).toContainText('Leksjon 2')
  await expect(page.getByRole('status')).not.toContainText('Ny leksjon')

  await page.getByRole('link', { name: 'Til klasserom' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Mine klasserom' })).toBeFocused()
  await expect(bar).toHaveCount(0)

  // The child still has no stars, neither here nor on the server.
  await page.goto('/read')
  await expect(locked).toBeVisible()
  await expect(page.getByRole('img', { name: '0 av 3 stjerner' })).toBeVisible()
  const results = await page.evaluate(async () => {
    const [child] = (await (await fetch('/api/children')).json()) as { id: number }[]
    return (await fetch(`/api/children/${String(child?.id)}/results`)).json() as Promise<unknown>
  })
  expect(results).toEqual([])
})

test('the bars never cover what has focus in a lesson that a teacher looks at', async ({
  page,
}) => {
  await createAccount(page)
  await page.goto('/classrooms')
  await page.getByRole('button', { name: 'Lag et klasserom' }).click()
  await page.getByLabel('Navn på klasserommet').fill('Klasse 1')
  await page.keyboard.press('Enter')
  await expect(page.getByRole('link', { name: 'Se som barn' })).toBeVisible()
  // The lowest ones. The others are tested without the bar.
  for (const size of LOW_SCREENS.slice(0, 2)) {
    await page.setViewportSize(size)
    for (const track of ['read', 'write'] as const) {
      await expectFocusInView(page, `/preview/${track}/lessons/test-1`, STEPS[track])
    }
  }
})
