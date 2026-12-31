import { expect, test, type Browser, type Page } from '@playwright/test'
import { expectAccessible } from './helpers'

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
