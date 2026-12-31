import { expect, test, type Page, type PlaywrightWorkerArgs } from '@playwright/test'
import { texts } from '../src/shared/texts'
import { LOW_SCREENS, STEPS, answer, expectFocusInView } from './helpers'

// These tests choose their own screen size, so they run once in each browser.

function isMiddleOfVisiblePartOnTop(element: Element) {
  const { left, right, top, bottom } = element.getBoundingClientRect()
  const middle = (Math.max(0, top) + Math.min(window.innerHeight, bottom)) / 2
  const onTop = document.elementFromPoint((left + right) / 2, middle)
  return onTop !== null && element.contains(onTop)
}

for (const [width, height] of [
  [360, 740],
  [844, 390],
  [800, 700],
  [820, 1180],
  [1280, 720],
  [1920, 950],
] as const) {
  test(`the map fits a screen of ${width} x ${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height })
    await page.goto('/read')
    await expect(page.getByRole('button', { name: 'Start' })).toBeInViewport()
    await expect(page.getByRole('button', { name: 'Prøve, Leksjon 1' })).toBeInViewport()
    // The header must not cover the lesson, and the name must fit next to the choice of map.
    const lesson = page.getByRole('button', { name: 'Prøve, Leksjon 1' })
    await expect.poll(() => lesson.evaluate(isMiddleOfVisiblePartOnTop)).toBe(true)
    const name = page.getByRole('link', { name: 'Tamizhlingo' })
    expect(await name.evaluate((link) => link.scrollWidth - link.clientWidth)).toBeLessThan(1)
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      width,
    )
  })
}

for (const [width, height] of [
  [360, 500],
  [700, 400],
  [360, 640],
  [844, 390],
  [820, 1180],
  [1280, 720],
  [1920, 950],
] as const) {
  test(`the front page shows its name and Start at ${width} x ${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height })
    await page.goto('/')
    const name = page.getByRole('heading', { level: 1 })
    const start = page.getByRole('link', { name: 'Start' }).first()
    await expect(name).toBeInViewport({ ratio: 1 })
    await expect(start).toBeInViewport({ ratio: 1 })
    // Nothing lies on top of any part of the button.
    const covered = await start.evaluate((link) => {
      const { left, top, width, height } = link.getBoundingClientRect()
      return [0.1, 0.5, 0.9].filter((part) => {
        const onTop = document.elementFromPoint(left + width * part, top + height * 0.6)
        return !link.contains(onTop)
      })
    })
    expect(covered).toEqual([])
  })
}

test('the front page opens at the top, also from far down the map', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 420 })
  await page.goto('/read')
  await expect(page.getByRole('button', { name: 'Prøve, Leksjon 1' })).toBeVisible()
  await page.evaluate(() => {
    window.scrollTo(0, 400)
  })
  await page.getByRole('link', { name: 'Tamizhlingo' }).dispatchEvent('click')
  await expect(page.getByRole('heading', { level: 1 })).toBeInViewport({ ratio: 1 })
  expect(await page.evaluate(() => window.scrollY)).toBe(0)
})

test('the elephant stays in view when the screen is turned', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 })
  await page.goto('/read')
  await page.evaluate(() => {
    const result = { stars: 2, finishedOn: '2026-01-02' }
    localStorage.setItem('languagelearn.progress', JSON.stringify({ 'test-1': result }))
  })
  await page.reload()
  await expect(page.getByRole('status')).toContainText('Leksjon 2')

  await page.setViewportSize({ width: 360, height: 420 })
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(100)
  await expect(page.getByRole('button', { name: 'Prøve, Leksjon 2' })).toBeInViewport()
})

for (const [width, height] of [
  [360, 740],
  [820, 1180],
  [1280, 720],
  [1920, 950],
] as const) {
  for (const track of ['read', 'write'] as const) {
    test(`all pictures in a lesson on the ${track} map are equally large at ${width} x ${height}`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height })
      await page.goto(`/${track}/lessons/test-1`)
      const sizes = new Set<string>()
      for (let step = 0; step < STEPS[track]; step++) {
        await expect(page.getByRole('progressbar')).toHaveJSProperty('value', step)
        const screen = await page.evaluate(() => ({
          pictures: [...document.querySelectorAll('main img[src*="/media/"]')].map((picture) => {
            const { width, height } = picture.getBoundingClientRect()
            return `${Math.round(width)} x ${Math.round(height)}`
          }),
          width: document.documentElement.scrollWidth,
          height: document.documentElement.scrollHeight,
        }))
        const title = await page.getByRole('heading', { level: 1 }).innerText()
        // The pairs have all the pictures at once, so they are smaller there, but still alike.
        if (title === 'Finn parene') expect(new Set(screen.pictures).size).toBe(1)
        else screen.pictures.forEach((size) => sizes.add(size))
        // Everything is on the screen, without scrolling.
        expect(screen.width, title).toBeLessThanOrEqual(width)
        expect(screen.height, title).toBeLessThanOrEqual(height)
        await answer(page, title)
        await expect(page.getByRole('button', { name: 'Videre' })).toBeInViewport({ ratio: 1 })
        await page.getByRole('button', { name: 'Videre' }).click()
      }
      expect([...sizes]).toHaveLength(1)
    })
  }
}

for (const [width, height] of [
  [360, 740],
  [700, 900],
  [1280, 720],
] as const) {
  for (const track of ['read', 'write'] as const) {
    test(`the main button never moves in a lesson on the ${track} map at ${width} x ${height}`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height })
      await page.goto(`/${track}/lessons/test-1`)
      const button = page.getByRole('button', { name: /^(Sjekk|Videre)$/ })
      const places = new Set<string>()
      const note = async () => {
        const { x, y, width, height } = await button.evaluate((e) => e.getBoundingClientRect())
        places.add([x, y, width, height].map(Math.round).join(' '))
      }
      for (let step = 0; step < STEPS[track]; step++) {
        await expect(page.getByRole('progressbar')).toHaveJSProperty('value', step)
        await expect(button).toBeDisabled()
        await note()
        const task = page.locator('main [data-task] button').first()
        await task.hover()
        const before = await task.evaluate((e) => e.getBoundingClientRect().top)
        await answer(page, await page.getByRole('heading', { level: 1 }).innerText())
        await note()
        // Nor does what the child answered with. A pressed letter sinks a little.
        const after = await task.evaluate((e) => e.getBoundingClientRect().top)
        expect(Math.abs(after - before)).toBeLessThan(6)
        await button.click()
      }
      expect([...places]).toHaveLength(1)
    })
  }
}

for (const [width, height] of [
  [360, 640],
  [375, 667],
  [820, 1180],
  [1280, 720],
] as const) {
  test(`five pairs fit without scrolling at ${width} x ${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height })
    // As many words as in a real lesson. The test lessons have three each.
    await page.route('/api/lessons/test-1', async (route) => {
      const response = await route.fetch()
      const lesson = (await response.json()) as { words: unknown[] }
      const other = await route.fetch({ url: route.request().url().replace('test-1', 'test-2') })
      const { words } = (await other.json()) as { words: unknown[] }
      await route.fulfill({
        response,
        json: { ...lesson, words: [...lesson.words, ...words.slice(0, 2)] },
      })
    })
    await page.goto('/read/lessons/test-1')
    const heading = page.getByRole('heading', { level: 1 })
    for (let step = 0; step < 10; step++) {
      await expect(page.getByRole('progressbar')).toHaveJSProperty('value', step)
      const title = await heading.innerText()
      if (title === 'Finn parene') break
      await answer(page, title)
      await page.getByRole('button', { name: 'Videre' }).click()
    }
    await expect(heading).toHaveText('Finn parene')
    await expect(page.locator('main [data-task] button')).toHaveCount(10)
    const size = await page.evaluate(() => ({
      width: document.documentElement.scrollWidth,
      height: document.documentElement.scrollHeight,
      smallest: Math.min(
        ...[...document.querySelectorAll('main [data-task] button')].map(
          (button) => button.getBoundingClientRect().height,
        ),
      ),
    }))
    expect(size.width).toBeLessThanOrEqual(width)
    expect(size.height).toBeLessThanOrEqual(height)
    expect(size.smallest).toBeGreaterThanOrEqual(56)
  })
}

for (const { width, height } of LOW_SCREENS) {
  for (const track of ['read', 'write'] as const) {
    test(`the panel never covers what has focus on the ${track} map at ${width} x ${height}`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height })
      await expectFocusInView(page, `/${track}/lessons/test-1`, STEPS[track])
    })
  }
}

for (const [width, height] of [
  [844, 390],
  [360, 560],
] as const) {
  test(`the main button is in view before scrolling at ${width} x ${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height })
    await page.goto('/write/lessons/test-1')
    await expect(page.getByRole('button', { name: 'Sjekk' })).toBeInViewport({ ratio: 1 })
    // The page is higher than the screen, so this is because the panel stays in place.
    expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBeGreaterThan(height)
  })
}

/** The buttons in the bottom panel of a lesson that lie on top of each other. */
function overlappingButtons(page: Page) {
  return page.locator('main [data-task] + div').evaluate((panel) => {
    const buttons = [...panel.querySelectorAll('button')]
    return buttons.flatMap((one, i) =>
      buttons.slice(i + 1).flatMap((other) => {
        const a = one.getBoundingClientRect()
        const b = other.getBoundingClientRect()
        const apart =
          a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top
        return apart ? [] : [`${one.innerText} and ${other.innerText}`]
      }),
    )
  })
}

/** Starts a browser where the text size in the settings is changed. Not possible in WebKit. */
function launchWithTextSize(
  playwright: PlaywrightWorkerArgs['playwright'],
  browserName: 'chromium' | 'firefox' | 'webkit',
  size: number,
) {
  // The setting in the browser. A font size on the page would not change the media queries.
  return playwright[browserName].launch(
    browserName === 'firefox'
      ? { firefoxUserPrefs: { 'font.size.variable.x-western': size } }
      : { args: [`--blink-settings=defaultFontSize=${size}`] },
  )
}

async function expectTextSize(page: Page, size: number) {
  const fontSize = await page.evaluate(() => getComputedStyle(document.documentElement).fontSize)
  expect(fontSize).toBe(`${size}px`)
}

for (const percent of [150, 200]) {
  test(`the panel has room for text at ${percent}%`, async ({
    playwright,
    browserName,
    baseURL,
  }) => {
    test.skip(browserName === 'webkit', 'Its text size can not be set from a test')
    test.slow()
    const size = (16 * percent) / 100
    const browser = await launchWithTextSize(playwright, browserName, size)
    try {
      const page = await browser.newPage({ baseURL: baseURL ?? '', locale: 'nb-NO' })
      for (const track of ['read', 'write'] as const) {
        await page.goto(`/${track}/lessons/test-1`)
        await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
        await expectTextSize(page, size)
        for (const width of [600, 640, 768, 844, 1024]) {
          await page.setViewportSize({ width, height: 768 })
          expect.soft(await overlappingButtons(page), `${track}, ${width}`).toEqual([])
        }
      }
      // Whole lessons take time, so only on the map with the long hints.
      for (const [width, height] of [
        // At 200%, just high enough for the panel to stay in place, and the hint takes the most lines.
        [600, 970],
        [844, 700],
        [1024, 768],
      ] as const) {
        await test.step(`${width} x ${height}`, async () => {
          await page.setViewportSize({ width, height })
          await expectFocusInView(page, '/read/lessons/test-1', STEPS.read)
        })
      }
    } finally {
      await browser.close()
    }
  })
}

/** Made up, and as wide as the longest real words. A hyphen would let the browser divide them. */
const LONG_WORDS = ['sunnywaterfall', 'leafywaterfall', 'wavywaterfalls']
const LONG_LATIN = 'sunnywaterways'
const LONG_IN_HINT = 'sunnywaterwaywort'

/**
 * The words in a lesson that are cut off, stick out of their box, have a mark on top, or are
 * smaller than the smallest text at normal size. Also the pictures that stick out of the bubble.
 */
function unreadableWords(page: Page) {
  return page.locator('main section').evaluate((section) =>
    // Not the word that is being written, which may take more lines.
    [...section.querySelectorAll('[lang^=ta]:not([role=status]), [class*="speech"] img')].flatMap(
      (element) => {
        const range = document.createRange()
        if (element.matches('img')) range.selectNode(element)
        else range.selectNodeContents(element)
        const text = range.getBoundingClientRect()
        const line = element.getBoundingClientRect()
        const container = element.closest('button, [class*="speech"], [data-task] + div')
        if (!container) return [`${element.textContent} has no box`]
        const box = container.getBoundingClientRect()
        const { borderLeftWidth, paddingLeft } = getComputedStyle(container)
        const edge = parseFloat(borderLeftWidth) + parseFloat(paddingLeft)
        const problems: string[] = []
        const smallest = element.matches('[class*="speech"] strong') ? 24 : 18
        if (parseFloat(getComputedStyle(element).fontSize) < smallest) problems.push('is too small')
        // Half a pixel, because the browsers round differently.
        const left = Math.max(0, box.left + edge) - 0.5
        const right = Math.min(innerWidth, box.right - edge) + 0.5
        if (text.left < left || text.right > right) {
          problems.push('is too wide')
        }
        if (line.top < box.top || line.bottom > box.bottom) problems.push('is too high')
        for (const mark of container.querySelectorAll(':scope > [aria-hidden]')) {
          const on = mark.getBoundingClientRect()
          const beside = on.left >= text.right || on.right <= text.left
          if (!beside && on.top < line.bottom && on.bottom > line.top) {
            problems.push('is under a mark')
          }
        }
        return problems.map((problem) => `${element.textContent || 'picture'} ${problem}`)
      },
    ),
  )
}

for (const percent of [125, 150, 200]) {
  test(`the longest words can be read at ${percent}%`, async ({
    playwright,
    browserName,
    baseURL,
  }) => {
    test.skip(browserName === 'webkit', 'Its text size can not be set from a test')
    test.slow()
    const size = (16 * percent) / 100
    const browser = await launchWithTextSize(playwright, browserName, size)
    try {
      const page = await browser.newPage({
        baseURL: baseURL ?? '',
        locale: 'nb-NO',
        reducedMotion: 'reduce',
      })
      await page.route('/api/lessons/test-1', async (route) => {
        const response = await route.fetch()
        const lesson = (await response.json()) as { words: { meaning: object }[] }
        const words = lesson.words.map((word, i) => {
          const tamil = LONG_WORDS[i] ?? ''
          return {
            ...word,
            tamil,
            latin: LONG_LATIN,
            meaning: { ...word.meaning, nb: tamil },
            hint: { tamil: LONG_IN_HINT, latin: LONG_IN_HINT, approved: true },
          }
        })
        await route.fulfill({ response, json: { ...lesson, words } })
      })
      const expectReadable = async (when: string) => {
        for (const width of [320, 360, 375, 412, 479, 560, 640, 700, 768, 800, 844, 1024]) {
          // Three columns, where the mark touches the longest words, as it does at normal size.
          if (width / size > 50) continue
          await page.setViewportSize({ width, height: 768 })
          expect.soft(await unreadableWords(page), `${when}, ${width}`).toEqual([])
        }
      }

      const heading = page.getByRole('heading', { level: 1 })
      await page.goto('/write/lessons/test-1')
      await expect(heading).toHaveText('Skriv ordet på tamil')
      await expectReadable('Skriv ordet på tamil')

      await page.goto('/read/lessons/test-1')
      await expect(heading).toBeVisible()
      await expectTextSize(page, size)
      const titles = new Set<string>()
      for (let step = 0; step < STEPS.read; step++) {
        await expect(page.getByRole('progressbar')).toHaveJSProperty('value', step)
        const title = await heading.innerText()
        titles.add(title)
        if (title === 'Hva betyr ordet?') {
          await page.getByRole('button', { name: 'Hint' }).click()
          await expectReadable(`${title}, with a hint`)
        }
        await answer(page, title)
        await expectReadable(`${title}, answered`)
        await page.getByRole('button', { name: 'Videre' }).click()
      }
      expect([...titles].sort()).toEqual(['Finn parene', 'Hva betyr ordet?', 'Hvilket ord passer?'])
    } finally {
      await browser.close()
    }
  })
}

/** What sticks out of the end page of a lesson: out of the screen, the panel or a button. */
function cutOffAtTheEnd(page: Page) {
  return page.locator('main section').evaluate((section) => {
    const panel = section.querySelector('h1')?.parentElement
    if (!panel) return ['there is no panel']
    const isInside = (part: Element | Range, container: Element) => {
      const { left, right } = part.getBoundingClientRect()
      const box = container.getBoundingClientRect()
      const { borderLeftWidth, paddingLeft } = getComputedStyle(container)
      const edge = parseFloat(borderLeftWidth) + parseFloat(paddingLeft)
      // Half a pixel, because the browsers round differently.
      return left >= box.left + edge - 0.5 && right <= box.right - edge + 0.5
    }
    const pictures = [...panel.querySelectorAll('[data-friend], [data-mood], [role=img] svg')]
    const texts = [...panel.querySelectorAll('h1, p, button')]
    return [
      ...(isInside(panel, section) && section.scrollWidth <= innerWidth ? [] : ['panel']),
      ...pictures
        .filter((picture) => !isInside(picture, panel))
        .map((e) => e.outerHTML.slice(0, 60)),
      ...texts
        .filter((element) => {
          // The text can be wider than its element.
          const text = document.createRange()
          text.selectNodeContents(element)
          const container = element.matches('button') ? element : panel
          return !isInside(element, panel) || !isInside(text, container)
        })
        .map((element) => element.textContent),
    ]
  })
}

for (const percent of [100, 150, 200]) {
  test(`nothing on the end page is cut off at ${percent}%`, async ({
    playwright,
    browserName,
    baseURL,
  }) => {
    test.skip(browserName === 'webkit', 'Its text size can not be set from a test')
    test.slow()
    const size = (16 * percent) / 100
    const browser = await launchWithTextSize(playwright, browserName, size)
    try {
      const page = await browser.newPage({
        baseURL: baseURL ?? '',
        locale: 'nb-NO',
        reducedMotion: 'reduce',
      })
      await page.goto('/write/lessons/test-1')
      const heading = page.getByRole('heading', { level: 1 })
      await expect(heading).toBeVisible()
      await expectTextSize(page, size)
      for (let step = 0; step < STEPS.write; step++) {
        await expect(page.getByRole('progressbar')).toHaveJSProperty('value', step)
        await answer(page, await heading.innerText())
        await page.getByRole('button', { name: 'Videre' }).click()
      }
      await expect(heading).toHaveText(texts.nb.done)
      await expect(page.locator('main section [data-earned]')).toHaveCount(3)

      // The page has other texts after few stars and in English. Only the words are changed here.
      for (const [language, t] of Object.entries(texts)) {
        for (const [title, text, main, quiet] of [
          [t.done, t.doneText(10), t.goOn, t.playAgain],
          [t.doneFewStars, t.needMoreStars(2), t.playAgain, t.toMap],
        ] as const) {
          await heading.evaluate((element, title) => (element.textContent = title), title)
          await page
            .locator('main section p')
            .evaluate((element, text) => (element.textContent = text), text)
          const buttons = page.locator('main section button')
          await buttons.first().evaluate((element, text) => (element.textContent = text), main)
          await buttons.last().evaluate((element, text) => (element.textContent = text), quiet)
          for (const width of [320, 360, 375, 412, 480, 560, 640, 768, 844, 1024]) {
            await page.setViewportSize({ width, height: 768 })
            expect.soft(await cutOffAtTheEnd(page), `${language}, ${title}, ${width}`).toEqual([])
          }
        }
      }
    } finally {
      await browser.close()
    }
  })
}

test('a double click on Check does not skip the feedback', async ({ page }) => {
  await page.goto('/write/lessons/test-1')
  await page.locator('main [data-task] button').first().click()
  await page.getByRole('button', { name: 'Sjekk' }).dblclick()
  await expect(page.getByRole('button', { name: 'Videre' })).toBeVisible()
  await expect(page.getByText('Nesten!')).toBeVisible()
  await page.getByRole('button', { name: 'Videre' }).click()
  await expect(page.getByRole('progressbar')).toHaveJSProperty('value', 1)
})

test('a long word stays inside the speech bubble on a phone', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 })
  // As wide as the longest real words.
  await page.route('/api/lessons/test-1', async (route) => {
    const response = await route.fetch()
    await route.fulfill({
      response,
      // Any of them can come first.
      body: (await response.text()).replace(/"ta-(sun|leaf|wave)"/g, '"sunnywaterfall"'),
    })
  })
  await expect(async () => {
    await page.goto('/read/lessons/test-1')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Hva betyr ordet?', {
      timeout: 2000,
    })
  }).toPass()
  const word = page.getByText('sunnywaterfall')
  const space = await word.evaluate((element) => {
    const range = document.createRange()
    range.selectNodeContents(element)
    const text = range.getBoundingClientRect()
    const bubble = element.closest('[class*="speech"]')?.getBoundingClientRect()
    return bubble && Math.min(text.left - bubble.left, bubble.right - text.right)
  })
  expect(space).toBeGreaterThan(3)
})

for (const path of [
  '/',
  '/read',
  '/write',
  '/read/lessons/test-1',
  '/write/lessons/test-1',
  '/read/lessons/nope',
  '/account',
  '/classrooms',
  '/credits',
  '/nope',
]) {
  test(`${path} does not scroll sideways on a small phone`, async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 })
    await page.goto(path)
    await expect(page.locator('main')).not.toContainText('Laster')
    await expect(page.locator('main')).not.toBeEmpty()
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360)
  })
}

test('the header stays usable when the tall map has scrolled', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 420 })
  await page.goto('/read')
  await page.evaluate(() => {
    const result = { stars: 2, finishedOn: '2026-01-02' }
    localStorage.setItem('languagelearn.progress', JSON.stringify({ 'test-1': result }))
  })
  await page.setViewportSize({ width: 360, height: 640 })
  await page.reload()
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(100)
  await expect(page.getByRole('link', { name: 'Skrive' })).toBeInViewport({ ratio: 1 })

  // The first row is hidden, but comes back for those who use a keyboard.
  await page.keyboard.press('Shift')
  await page.getByRole('button', { name: 'English' }).focus()
  await expect(page.getByRole('button', { name: 'English' })).toBeInViewport({ ratio: 1 })
})
