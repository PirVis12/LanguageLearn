import { expect, test, type Locator, type Page } from '@playwright/test'
import { STEPS, answer, expectAccessible, pressTab, pressWithKeyboard } from './helpers'

test('a child takes a whole lesson, and the stars are kept', async ({ page }) => {
  await page.goto('/read')
  await expect(page.getByRole('heading', { name: 'Hva vil du lære?' })).toBeVisible()
  await expectAccessible(page)
  await page.getByRole('button', { name: 'Start' }).click()

  const heading = page.getByRole('heading', { level: 1 })
  const next = page.getByRole('button', { name: 'Videre' })
  const checked = new Set<string>()
  const seen = new Set<string>()

  for (let step = 0; step < STEPS.read; step++) {
    await expect(page.getByRole('progressbar')).toHaveJSProperty('value', step)
    const title = await heading.innerText()

    if (title === 'Hva betyr ordet?') {
      seen.add(await page.locator('main [lang=ta]').first().innerText())
    }
    await answer(page, title)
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
  await page.goto('/read')
  await page.getByRole('button', { name: 'English' }).click()
  await expect(page.getByRole('heading', { name: 'What do you want to learn?' })).toBeVisible()
  await page.reload()
  await expect(page.getByRole('heading', { name: 'What do you want to learn?' })).toBeVisible()
})

test('an adult finds the picture credits with the keyboard', async ({ page }) => {
  await page.goto('/read')
  await expect(page.getByRole('heading', { name: 'Hva vil du lære?' })).toBeVisible()
  await pressWithKeyboard(page, page.getByRole('link', { name: 'Bilder og lisenser' }))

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
    await page.goto('/read')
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
      // With the keyboard, because Safari gives no focus to a button that is clicked.
      await open.press('Enter')
      await expect(page.getByRole('button', { name: 'Avbryt' })).toBeFocused()
      await close()
      await expect(page.getByRole('dialog')).toBeHidden()
      await expect(open).toBeFocused()
    }
    await expect(stars(page, 2)).toBeVisible()
  })
})

test('the next lesson opens with two stars', async ({ page }) => {
  await page.goto('/read')
  // It can be pressed to hear why, although it is marked as disabled.
  await page.getByRole('button', { name: 'Prøve, Leksjon 2, låst' }).click({ force: true })
  await expect(page.getByRole('status')).toHaveText(
    'Låst! Få 2 stjerner på Prøve, Leksjon 1, først.',
  )
  await expect(page).toHaveURL('/read')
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
  await expect(page).toHaveURL('/read/lessons/test-2')
})

for (const [track, titles] of [
  ['read', ['Hva betyr ordet?', 'Hvilket ord passer?']],
  ['write', ['Skriv ordet på tamil', 'Husker du ordet?']],
] as const) {
  test(`hints on the ${track} map help without giving the answer, and only approved ones are shown`, async ({
    page,
  }) => {
    await page.goto(`/${track}/lessons/test-1`)
    const heading = page.getByRole('heading', { level: 1 })
    const hint = page.getByRole('button', { name: 'Hint' })
    const checked = new Set<string>()

    for (let step = 0; step < STEPS[track]; step++) {
      await expect(page.getByRole('progressbar')).toHaveJSProperty('value', step)
      const title = await heading.innerText()
      if (track === 'write' || title === 'Hvilket ord passer?') {
        await hint.click()
        await expect(page.locator('[data-hint]')).toHaveText(/^Starter med: t/)
        await expect(page.locator('[data-hint]')).toBeFocused()
        checked.add(title)
      } else if (
        title === 'Hva betyr ordet?' &&
        (await page.locator('main [lang=ta]').innerText()) === 'ta-sun'
      ) {
        await hint.click()
        await expect(page.getByText('clue-sun', { exact: true })).toBeVisible()
        if (!checked.has(title)) await expectAccessible(page)
        checked.add(title)
      } else {
        await expect(hint).toHaveCount(0)
      }
      await answer(page, title)
      await page.getByRole('button', { name: 'Videre' }).click()
    }
    for (const title of titles) {
      expect(checked).toContain(title)
    }
    // A hint costs no stars.
    await expect(page.getByRole('img', { name: '3 av 3 stjerner' })).toBeVisible()
  })
}

for (const [track, question] of [
  ['read', 'Hva vil du lære?'],
  ['write', 'Hva vil du skrive?'],
] as const) {
  test(`a whole lesson on the ${track} map can be taken with only the keyboard`, async ({
    page,
  }) => {
    const press = (button: Locator) => pressWithKeyboard(page, button)

    await page.goto(`/${track}`)
    await expect(page.getByRole('heading', { name: question })).toBeVisible()
    await press(page.getByRole('button', { name: 'Start' }))

    for (let step = 0; step < STEPS[track]; step++) {
      await expect(page.getByRole('progressbar')).toHaveJSProperty('value', step)
      const heading = page.getByRole('heading', { level: 1 })
      await expect(heading).toBeFocused()

      // Every button, in the order they are on the screen. The way out comes before the heading.
      await pressTab(page, true)
      for (const button of await page.locator('main button:enabled').all()) {
        await expect(button).toBeFocused()
        await expect(button).toHaveCSS('outline-style', 'solid')
        await pressTab(page)
      }
      await answer(page, await heading.innerText(), press)
      await press(page.getByRole('button', { name: 'Videre' }))
    }

    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Hurra!')
    await press(page.getByRole('button', { name: 'Gå videre' }))
    await expect(page.getByRole('status')).toContainText('Leksjon 2')
  })
}

test('the writing map has its own lessons and stars, and is remembered', async ({ page }) => {
  await page.goto('/read')
  await page.evaluate(() => {
    // Stored by version 1, which had only the reading map.
    const result = { stars: 3, finishedOn: '2026-01-02' }
    localStorage.setItem('languagelearn.progress', JSON.stringify({ 'test-1': result }))
  })
  await page.reload()
  const maps = page.getByRole('navigation', { name: 'Velg kart' })
  await expect(maps.getByRole('link', { name: 'Lese' })).toHaveAttribute('aria-current', 'page')
  await expect(page.getByRole('status')).toContainText('Leksjon 2')

  await pressWithKeyboard(page, maps.getByRole('link', { name: 'Skrive' }))
  await expect(page).toHaveURL('/write')
  await expect(maps.getByRole('link', { name: 'Skrive' })).toHaveAttribute('aria-current', 'page')
  // The front page leads back to the map in use, also without loading the page again.
  await page.getByRole('link', { name: 'Tamizhlingo' }).click()
  await expect(page).toHaveURL('/')
  await page.getByRole('link', { name: 'Fortsett' }).first().click()
  await expect(page).toHaveURL('/write')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Hva vil du skrive?')
  await expect(page.getByRole('button', { name: 'Prøve, Leksjon 2, låst' })).toBeVisible()
  await expectAccessible(page)

  await page.getByRole('button', { name: 'Start' }).click()
  const titles: string[] = []
  for (let step = 0; step < STEPS.write; step++) {
    await expect(page.getByRole('progressbar')).toHaveJSProperty('value', step)
    const title = await page.getByRole('heading', { level: 1 }).innerText()
    titles.push(title)
    await answer(page, title)
    await page.getByRole('button', { name: 'Videre' }).click()
  }
  // First with help, and then from memory.
  expect(titles).toEqual([
    ...Array<string>(3).fill('Skriv ordet på tamil'),
    ...Array<string>(3).fill('Husker du ordet?'),
  ])
  await page.getByRole('button', { name: 'Gå videre' }).click()
  await expect(page).toHaveURL('/write')
  await expect(page.getByRole('status')).toContainText('Leksjon 2')

  await page.goto('/')
  await page.getByRole('link', { name: 'Fortsett' }).first().click()
  await expect(page).toHaveURL('/write')
  await page.getByRole('button', { name: 'Slett fremgangen' }).click()
  await expect(page.getByRole('dialog')).toContainText('alle kartene')
  await page.getByRole('button', { name: 'Ja, slett' }).click()
  await maps.getByRole('link', { name: 'Lese' }).click()
  await expect(page.getByRole('img', { name: '0 av 3 stjerner' })).toBeVisible()
})

for (const path of ['/dance', '/dance/lessons/test-1']) {
  test(`${path} is not a page, because there is no such map`, async ({ page }) => {
    await page.goto(path)
    await expect(page.getByText('Vi fant ikke denne siden.')).toBeVisible()
    await page.getByRole('button', { name: 'Til kartet' }).click()
    await expect(page).toHaveURL('/read')
  })
}
