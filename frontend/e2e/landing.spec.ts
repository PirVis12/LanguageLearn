import { expect, test } from '@playwright/test'
import { expectAccessible, pressWithKeyboard } from './helpers'

test('someone new understands what this is, and starts with the keyboard', async ({ page }) => {
  const elsewhere: string[] = []
  page.on('request', (request) => {
    const { hostname, protocol } = new URL(request.url())
    if (protocol.startsWith('http') && hostname !== '127.0.0.1') elsewhere.push(request.url())
  })
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1 })).toHaveAccessibleName('தமிழ்லிங்கோ')
  const start = page.getByRole('link', { name: 'Start' }).first()
  await expect(start).toBeInViewport({ ratio: 1 })
  for (const name of ['Slik virker det', 'Velg et sted', 'Ta en leksjon', 'Samle stjerner']) {
    await expect(page.getByRole('heading', { name })).toBeVisible()
  }
  await expect(page.getByText('Ingen kjøp og ingen reklame.')).toBeVisible()
  await expect(
    page.getByText('Uten konto lagres stjerner og valg bare i denne nettleseren.'),
  ).toBeVisible()
  await expectAccessible(page)

  await pressWithKeyboard(page, start)
  await expect(page).toHaveURL('/read')
  await expect(page.getByRole('button', { name: 'Start', exact: true })).toBeVisible()
  expect(elsewhere).toEqual([])
})

test('the language chosen on the front page follows into the app', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'English' }).click()
  await expect(page.getByRole('heading', { name: 'How it works' })).toBeVisible()
  await expectAccessible(page)

  await page.getByRole('link', { name: 'Start' }).first().click()
  await expect(page.getByRole('heading', { name: 'What do you want to learn?' })).toBeVisible()
})
