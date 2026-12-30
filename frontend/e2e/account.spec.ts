import { readFile } from 'node:fs/promises'
import { expect, test, type Page } from '@playwright/test'
import { expectAccessible, pressWithKeyboard } from './helpers'

const PASSWORD = 'correct horse battery'

async function fillIn(page: Page, username: string, password: string) {
  await page.getByLabel('Brukernavn').fill(username)
  await page.getByLabel('Passord', { exact: true }).fill(password)
}

test('an adult creates an account, stays logged in, logs out and logs in', async ({
  page,
  context,
}) => {
  // The browsers share a database.
  const username = `test-${crypto.randomUUID().slice(0, 13)}`
  await page.goto('/read')
  await pressWithKeyboard(page, page.getByRole('link', { name: 'Konto for voksne' }))
  await expect(page.getByRole('heading', { level: 1, name: 'Logg inn' })).toBeFocused()
  await expectAccessible(page)
  expect((await context.cookies()).map((cookie) => cookie.name)).not.toContain('SESSION')

  await page.getByRole('button', { name: 'Lag en konto' }).click()
  await fillIn(page, username, 'kort')
  await page.keyboard.press('Enter')
  await expect(page.getByRole('alert')).toContainText('minst 12 tegn')
  await expectAccessible(page)
  await fillIn(page, username, PASSWORD)
  await page.getByRole('button', { name: 'Lag en konto' }).click()

  await expect(page.getByText(username)).toBeVisible()
  await expectAccessible(page)
  await page.reload()
  await expect(page.getByText(username)).toBeVisible()
  const session = (await context.cookies()).find((cookie) => cookie.name === 'SESSION')
  expect(session).toMatchObject({ httpOnly: true, sameSite: 'Strict' })
  expect(await page.evaluate(() => document.cookie)).not.toContain('SESSION')

  await page.getByRole('button', { name: 'Logg ut' }).click()
  await expect(page.getByRole('heading', { name: 'Logg inn' })).toBeVisible()
  await page.reload()
  await fillIn(page, username, 'feil passord')
  await page.getByRole('button', { name: 'Logg inn' }).click()
  await expect(page.getByRole('alert')).toHaveText('Feil brukernavn eller passord.')
  await fillIn(page, username.toUpperCase(), PASSWORD)
  await page.getByRole('button', { name: 'Logg inn' }).click()
  await expect(page.getByText(username)).toBeVisible()
})

test('an adult changes the password, downloads everything and deletes the account', async ({
  page,
  browser,
}) => {
  const username = `test-${crypto.randomUUID().slice(0, 13)}`
  const newPassword = 'another long password'
  await page.goto('/account')
  await page.getByRole('button', { name: 'Lag en konto' }).click()
  await fillIn(page, username, PASSWORD)
  await page.getByRole('button', { name: 'Lag en konto' }).click()
  await page.getByRole('button', { name: 'Legg til et barn' }).click()
  await page.getByLabel('Kallenavn').fill('Sunny')
  await page.getByRole('radio', { name: 'Ugle' }).check()
  await page.getByRole('button', { name: 'Lagre' }).click()
  await expect(page.getByText(/^Sunny: .*\(ugle\).* 0 stjerner/)).toBeVisible()

  const elsewhere = await (await browser.newContext()).newPage()
  await elsewhere.goto('/account')
  await fillIn(elsewhere, username, PASSWORD)
  await elsewhere.getByRole('button', { name: 'Logg inn' }).click()
  await expect(elsewhere.getByText(username)).toBeVisible()

  await pressWithKeyboard(page, page.getByRole('button', { name: 'Bytt passord' }))
  await expect(page.getByRole('heading', { name: 'Bytt passord' })).toBeFocused()
  await page.getByLabel('Gammelt passord').fill(PASSWORD)
  await page.getByLabel('Nytt passord').fill(newPassword)
  await expectAccessible(page)
  await page.keyboard.press('Enter')
  await expect(page.getByText('Passordet er byttet.')).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Styr kontoen' })).toBeFocused()
  await elsewhere.reload()
  await expect(elsewhere.getByRole('heading', { name: 'Logg inn' })).toBeVisible()
  await elsewhere.context().close()

  await page.reload()
  const downloading = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Last ned alt' }).click()
  const file = await readFile(await (await downloading).path(), 'utf8')
  expect(JSON.parse(file)).toMatchObject({
    username,
    children: [{ nickname: 'Sunny', animal: 'owl', results: [] }],
  })
  expect(file).not.toContain('bcrypt')

  await page.getByRole('button', { name: 'Slett kontoen' }).click()
  const dialog = page.getByRole('dialog')
  await expect(dialog.getByLabel('Passord')).toBeFocused()
  await dialog.getByLabel('Passord').fill(PASSWORD)
  await page.keyboard.press('Enter')
  await expect(dialog.getByRole('alert')).toHaveText('Feil passord.')
  await expectAccessible(page)
  await dialog.getByLabel('Passord').fill(newPassword)
  await dialog.getByRole('button', { name: 'Ja, slett' }).click()
  await expect(page.getByText('Kontoen er slettet.')).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Logg inn' })).toBeFocused()

  await fillIn(page, username, newPassword)
  await page.getByRole('button', { name: 'Logg inn' }).click()
  await expect(page.getByRole('alert')).toHaveText('Feil brukernavn eller passord.')
})

test('the log out button does not move while the page is loading', async ({ page }) => {
  const username = `test-${crypto.randomUUID().slice(0, 13)}`
  await page.goto('/account')
  await page.getByRole('button', { name: 'Lag en konto' }).click()
  await fillIn(page, username, PASSWORD)
  await page.getByRole('button', { name: 'Lag en konto' }).click()
  await expect(page.getByText('Passordet ditt, men bare')).toBeVisible()

  let answer: () => void = () => undefined
  const held = new Promise<void>((resolve) => {
    answer = resolve
  })
  for (const path of ['/api/children', '/api/account/data']) {
    await page.route(path, async (route) => {
      await held
      await route.continue()
    })
  }
  await page.reload()
  const button = page.getByRole('button', { name: 'Logg ut' })
  await expect(button).toBeVisible()
  const before = await button.boundingBox()
  answer()
  await expect(page.getByText('Passordet ditt, men bare')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Legg til et barn' })).toBeVisible()
  expect(await button.boundingBox()).toEqual(before)
})
