import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'

async function expectAccessible(page: Page) {
  const { violations } = await new AxeBuilder({ page }).analyze()
  expect(violations.map((violation) => `${violation.id}: ${violation.help}`)).toEqual([])
}

/** Collects the words that are played. The sound's address tells which word it is. */
async function listenForSounds(page: Page) {
  const sounds: string[] = []
  await page.exposeFunction('soundPlayed', (url: string) => {
    const match = /\/media\/audio\/(\w+)\.mp3/.exec(url)
    if (match?.[1]) sounds.push(match[1])
  })
  await page.addInitScript(() => {
    // eslint-disable-next-line @typescript-eslint/unbound-method -- called with the right element below
    const play = HTMLMediaElement.prototype.play
    HTMLMediaElement.prototype.play = function () {
      ;(window as unknown as { soundPlayed: (url: string) => void }).soundPlayed(this.src)
      return play.call(this)
    }
  })
  return sounds
}

test('a child takes a whole lesson, and the stars are kept', async ({ page }) => {
  const sounds = await listenForSounds(page)
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Hva vil du lære?' })).toBeVisible()
  await expectAccessible(page)
  await page.getByRole('link', { name: /Leksjon 1/ }).click()

  const heading = page.getByRole('heading', { level: 1 })
  const next = page.getByRole('button', { name: 'Videre' })
  const checked = new Set<string>()
  const seen = new Set<string>()

  for (let step = 0; step < 12; step++) {
    await expect(page.getByRole('progressbar')).toHaveJSProperty('value', step)
    const title = await heading.innerText()

    if (title === 'Et nytt ord') {
      seen.add(await page.locator('[lang=ta]').innerText())
      await page.getByRole('button', { name: 'Hør ordet' }).click()
    } else if (title === 'Hva hører du?') {
      const before = sounds.length
      await page.getByRole('button', { name: 'Hør ordet' }).click()
      await expect.poll(() => sounds.length).toBeGreaterThan(before)
      await page.getByRole('button', { name: `nb-${sounds.at(-1) ?? ''}` }).click()
      await expect(page.getByText('Riktig!')).toBeVisible()
    } else if (title === 'Hvilken lyd passer?') {
      const answer = await page.getByRole('img', { name: /^nb-/ }).getAttribute('alt')
      for (const number of [1, 2, 3]) {
        const before = sounds.length
        await page.getByRole('button', { name: `Lyd ${String(number)}` }).click()
        await expect.poll(() => sounds.length).toBeGreaterThan(before)
        if (`nb-${sounds.at(-1) ?? ''}` === answer) break
      }
      await page.getByRole('button', { name: 'Denne!' }).click()
      await expect(page.getByText('Riktig!')).toBeVisible()
    } else {
      expect(title).toBe('Nå er det din tur')
      if (!checked.has(title)) {
        await page.getByRole('button', { name: 'Ta opp stemmen din' }).click()
        await page.getByRole('button', { name: 'Stopp opptaket' }).click()
        await page.getByRole('button', { name: 'Hør begge' }).click()
        await expect(page.getByText('Opptaket blir ikke lagret.')).toBeVisible()
      }
    }
    await expect(page.getByRole('alert')).toHaveCount(0)
    if (!checked.has(title)) await expectAccessible(page)
    checked.add(title)
    await next.click()
  }

  await expect(heading).toHaveText('Hurra!')
  await expect(page.getByRole('img', { name: '3 av 3 stjerner' })).toBeVisible()
  await expectAccessible(page)
  expect([...seen].sort()).toEqual(['ta-leaf', 'ta-sun', 'ta-wave'])

  await page.getByRole('button', { name: 'Ferdig' }).click()
  await page.reload()
  await expect(page.getByRole('img', { name: '3 av 3 stjerner' })).toBeVisible()
})

test('the language can be changed and is remembered', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'English' }).click()
  await expect(page.getByRole('heading', { name: 'What do you want to learn?' })).toBeVisible()
  await page.reload()
  await expect(page.getByRole('heading', { name: 'What do you want to learn?' })).toBeVisible()
})
