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
