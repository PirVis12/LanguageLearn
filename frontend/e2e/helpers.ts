import AxeBuilder from '@axe-core/playwright'
import { expect, type Locator, type Page } from '@playwright/test'

export async function expectAccessible(page: Page) {
  const { violations } = await new AxeBuilder({ page }).analyze()
  expect(violations.map((violation) => `${violation.id}: ${violation.help}`)).toEqual([])
}

/**
 * The questions in lesson test-1, which has three words. Each is asked about twice, and the reading
 * map also has the pairs.
 */
export const STEPS = { read: 7, write: 6 }

/** Does one step of a lesson right. */
export async function answer(
  page: Page,
  title: string,
  press: (button: Locator) => Promise<void> = (button) => button.click(),
) {
  const word = page.locator('main [lang=ta]').first()
  if (title === 'Hva betyr ordet?') {
    const tamil = await word.innerText()
    await press(page.getByRole('button', { name: tamil.replace('ta-', 'nb-') }))
  } else if (title === 'Hvilket ord passer?') {
    const meaning = (await page.getByRole('img', { name: /^nb-/ }).getAttribute('alt')) ?? ''
    await press(page.getByRole('button', { name: meaning.replace('nb-', 'ta-') }))
  } else if (title === 'Finn parene') {
    // Only in main, because a copy of the question before can still be sliding out.
    for (const tamil of await page.locator('main [data-task] [lang=ta]').allInnerTexts()) {
      const name = new RegExp(`${tamil.replace('ta-', '(ta|nb)-')}\\b`)
      for (const button of await page.getByRole('button', { name }).all()) await press(button)
    }
    await expect(page.getByText('Du fant alle parene.')).toBeVisible()
  } else {
    expect(['Skriv ordet på tamil', 'Husker du ordet?']).toContain(title)
    const id = /nb-(\w+)/.exec(await page.locator('section').innerText())?.[1] ?? ''
    for (const letter of `ta-${id}`) {
      await press(page.getByRole('button', { name: letter, exact: true, pressed: false }).first())
    }
    await press(page.getByRole('button', { name: 'Sjekk' }))
  }
  await expect(page.getByText(/Supert!|Kjempebra!|Riktig!|Så flink!/)).toBeVisible()
}

/**
 * Goes to the next button or link, or to the one before. Safari on a Mac skips them with Tab alone,
 * unless the user has changed a setting, and uses Option and Tab instead.
 */
export async function pressTab(page: Page, back = false) {
  const browser = page.context().browser()?.browserType().name()
  const option = browser === 'webkit' && process.platform === 'darwin' ? 'Alt+' : ''
  await page.keyboard.press(`${option}${back ? 'Shift+' : ''}Tab`)
}

/** Finds a button or link with the keyboard, and presses Enter. */
export async function pressWithKeyboard(page: Page, target: Locator) {
  const isFocused = () => target.evaluate((element) => element === document.activeElement)
  for (let i = 0; i < 20 && !(await isFocused()); i++) await pressTab(page)
  await expect(target).toBeFocused()
  await page.keyboard.press('Enter')
}
