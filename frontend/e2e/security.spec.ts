import { expect, test } from '@playwright/test'
import { STEPS, answer } from './helpers'

test('every page has security headers, and works with them', async ({ page }) => {
  const refused: string[] = []
  await page.exposeFunction('refused', (what: string) => refused.push(what))
  await page.addInitScript(() => {
    document.addEventListener('securitypolicyviolation', (event) => {
      const { refused } = window as unknown as { refused: (what: string) => void }
      refused(`${event.violatedDirective}: ${event.blockedURI}`)
    })
  })

  for (const path of ['/', '/read', '/write', '/account', '/credits', '/nope']) {
    const headers = (await page.goto(path))?.headers() ?? {}
    expect(headers['content-security-policy'], path).toContain("default-src 'none'")
    expect(headers['content-security-policy'], path).not.toContain('unsafe')
    expect(headers['x-content-type-options'], path).toBe('nosniff')
    expect(headers['x-frame-options'], path).toBe('DENY')
    expect(headers['referrer-policy'], path).toBe('no-referrer')
    await expect(page.getByRole('heading').first()).toBeVisible()
  }
  await page.goto('/write/lessons/test-1')
  for (let step = 0; step < STEPS; step++) {
    await expect(page.getByRole('progressbar')).toHaveJSProperty('value', step)
    await answer(page, await page.getByRole('heading', { level: 1 }).innerText())
    await page.getByRole('button', { name: 'Videre' }).click()
  }
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Hurra!')
  expect(refused).toEqual([])
})

test('the browser refuses code in the page and requests to other sites', async ({ page }) => {
  await page.goto('/read')
  // Nothing is sent, because the browser stops it. The address does not exist either.
  const result = await page.evaluate(async () => {
    const script = document.createElement('script')
    script.textContent = 'document.title = "changed"'
    document.body.append(script)
    const sent = await fetch('https://elsewhere.invalid/').then(
      () => true,
      () => false,
    )
    const reasons = await new Promise<string[]>((resolve) => {
      const found: string[] = []
      document.addEventListener('securitypolicyviolation', (event) => {
        found.push(event.effectiveDirective)
        if (found.length === 2) resolve(found)
      })
      const picture = document.createElement('img')
      picture.src = 'https://elsewhere.invalid/picture.png'
      document.body.append(picture)
      void fetch('https://elsewhere.invalid/').catch(() => undefined)
    })
    return { sent, title: document.title, reasons: reasons.sort() }
  })
  expect(result.sent).toBe(false)
  expect(result.title).not.toBe('changed')
  expect(result.reasons).toEqual(['connect-src', 'img-src'])
})
