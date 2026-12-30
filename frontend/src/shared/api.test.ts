import { beforeEach, expect, it, vi } from 'vitest'
import { ApiError, getCredits, getThemes, logOut } from './api'

let token: string
let tokensSent: (string | null)[]

/** Accepts only the newest token, like the server. */
beforeEach(() => {
  token = 'new'
  tokensSent = []
  document.cookie = 'XSRF-TOKEN=old'
  vi.stubGlobal('fetch', (path: string, init?: RequestInit) => {
    if (path === '/api/account') {
      document.cookie = `XSRF-TOKEN=${token}`
      return Promise.resolve(Response.json({ username: null }))
    }
    const sent = new Headers(init?.headers).get('X-XSRF-TOKEN')
    tokensSent.push(sent)
    return Promise.resolve(new Response(null, { status: sent === 'new' ? 204 : 403 }))
  })
})

it('tries again with the new token when another answer has replaced it', async () => {
  await logOut()

  expect(tokensSent).toEqual(['old', 'new'])
})

it('tries only once more', async () => {
  token = 'wrong'

  await expect(logOut()).rejects.toEqual(new ApiError(403))
  expect(tokensSent).toEqual(['old', 'wrong'])
})

it('a new visitor gets one token, however much the page asks for at the same time', async () => {
  document.cookie = 'XSRF-TOKEN=; Max-Age=0'
  const withoutToken: string[] = []
  vi.stubGlobal('fetch', async (path: string) => {
    const isNew = !document.cookie.includes('XSRF-TOKEN')
    if (isNew) withoutToken.push(path)
    await Promise.resolve()
    if (isNew) document.cookie = 'XSRF-TOKEN=new'
    return Response.json([])
  })
  const { signal } = new AbortController()
  await Promise.all([getThemes(signal), getCredits(signal), getThemes(signal)])

  expect(withoutToken).toEqual(['/api/account'])
})
