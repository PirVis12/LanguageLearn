import AxeBuilder from '@axe-core/playwright'
import { expect, type Locator, type Page } from '@playwright/test'

export async function expectAccessible(page: Page) {
  const { violations } = await new AxeBuilder({ page }).analyze()
  expect(violations.map((violation) => `${violation.id}: ${violation.help}`)).toEqual([])
}

/** Does one step of a lesson right. Returns the word if the step shows a new one. */
export async function answer(
  page: Page,
  title: string,
  press: (button: Locator) => Promise<void> = (button) => button.click(),
) {
  const word = page.locator('main [lang=ta]').first()
  if (title === 'Et nytt ord') return word.innerText()

  if (title === 'Hva betyr ordet?' || title === 'Oversett til norsk') {
    const tamil = await word.innerText()
    await press(page.getByRole('button', { name: tamil.replace('ta-', 'nb-') }))
  } else if (title === 'Hvilket ord passer?') {
    const meaning = (await page.getByRole('img', { name: /^nb-/ }).getAttribute('alt')) ?? ''
    await press(page.getByRole('button', { name: meaning.replace('nb-', 'ta-') }))
  } else {
    expect(title).toBe('Skriv ordet på tamil')
    const id = /nb-(\w+)/.exec(await page.locator('section').innerText())?.[1] ?? ''
    for (const letter of `ta-${id}`) {
      await press(page.getByRole('button', { name: letter, exact: true, pressed: false }).first())
    }
    await press(page.getByRole('button', { name: 'Sjekk' }))
  }
  await expect(page.getByText(/Supert!|Kjempebra!|Riktig!|Så flink!/)).toBeVisible()
  return undefined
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
