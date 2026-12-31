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

/** Low or zoomed screens, where the bars of a lesson take much of the room. The lowest are first. */
export const LOW_SCREENS = [
  { width: 640, height: 360 },
  { width: 320, height: 256 },
  { width: 844, height: 390 },
  { width: 640, height: 500 },
  { width: 360, height: 560 },
]

/** Whether any part of what has focus can be seen, with nothing on top of it. */
function canSeeFocus() {
  const element = document.activeElement
  if (!element || element === document.body) return 'nothing has focus'
  const { left, top, width, height } = element.getBoundingClientRect()
  const parts = [0.1, 0.3, 0.5, 0.7, 0.9]
  const seen = parts.some((x) =>
    parts.some((y) =>
      element.contains(document.elementFromPoint(left + width * x, top + height * y)),
    ),
  )
  return seen ? 'seen' : `covered: ${element.textContent || element.outerHTML}`
}

/** All of it, except for a part of a pixel that is lost when the page scrolls. */
const WHOLE = { ratio: 0.99 }

/** Takes a whole lesson, and goes through every answer of each step with the keyboard, both ways. */
export async function expectFocusInView(page: Page, path: string, steps: number) {
  // Otherwise the answers may still be on their way in from the side.
  await page.emulateMedia({ reducedMotion: 'reduce' })
  // As wide as the longest real hints, which take several lines and make the panel higher.
  await page.route('/api/lessons/test-1', async (route) => {
    const response = await route.fetch()
    const body = (await response.text()).replaceAll(
      'clue-sun',
      'clue-sun in many long and warm sunny mornings',
    )
    await route.fulfill({ response, body })
  })
  await page.goto(path)

  for (let step = 0; step < steps; step++) {
    await expect(page.getByRole('progressbar')).toHaveJSProperty('value', step)
    const heading = page.getByRole('heading', { level: 1 })
    await expect(heading).toBeFocused()
    const title = await heading.innerText()
    const expectSeen = async (when: string) => {
      expect(await page.evaluate(canSeeFocus), `${title}, ${when}`).toBe('seen')
    }
    await expectSeen('heading')
    const answers = await page.locator('main [data-task] button:enabled').all()
    for (const button of answers) {
      await pressTab(page)
      await expect(button).toBeFocused()
      await expectSeen('forwards')
    }
    const hint = page.getByRole('button', { name: 'Hint' })
    const hasHint = (await hint.count()) > 0
    if (hasHint) {
      await pressWithKeyboard(page, hint)
      await expect(page.locator('[data-hint]')).toBeFocused()
      await expect(page.locator('[data-hint]')).toBeInViewport(WHOLE)
    }
    // Without a hint, the last answer still has focus.
    for (const button of answers.reverse().slice(hasHint ? 0 : 1)) {
      await pressTab(page, true)
      await expect(button).toBeFocused()
      await expectSeen(hasHint ? 'backwards with a hint' : 'backwards')
    }
    await answer(page, title)
    // Before the click, which would scroll to the button.
    const next = page.getByRole('button', { name: 'Videre' })
    await expect(page.locator('[data-answer] [tabindex="-1"]')).toBeInViewport(WHOLE)
    await expect(next).toBeInViewport(WHOLE)
    await next.click()
  }
}
