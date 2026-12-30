import type { Language } from './texts'

export type Text = Record<Language, string>

export interface Theme {
  id: string
  name: Text
  pictureUrl: string
  lessons: { id: string; pictureUrl: string }[]
}

export interface Word {
  id: string
  tamil: string
  latin: string
  meaning: Text
  pictureUrl: string
  /** A clue in Tamil, or null when there is none that may be shown. */
  hint: { tamil: string; latin: string; approved: boolean } | null
  approved: boolean
}

export interface Lesson {
  id: string
  themeId: string
  words: Word[]
}

/** Who made a photo. */
export interface Credit {
  wordId: string
  meaning: Text
  pictureUrl: string
  source: string
  author: string
  licence: string
  licenceUrl: string | null
  cropped: boolean
}

export class ApiError extends Error {
  readonly status: number
  /** Seconds to wait before trying again, if the API said so. */
  readonly retryAfter: number | undefined

  constructor(status: number, retryAfter?: number) {
    super(`The API answered with status ${status}`)
    this.status = status
    this.retryAfter = retryAfter
  }
}

async function getJson(path: string, signal?: AbortSignal): Promise<unknown> {
  const response = await fetch(path, signal ? { signal } : {})
  if (!response.ok) throw new ApiError(response.status)
  return response.json()
}

export function getThemes(signal: AbortSignal) {
  return getJson('/api/themes', signal) as Promise<Theme[]>
}

export function getLesson(id: string, signal: AbortSignal) {
  return getJson(`/api/lessons/${encodeURIComponent(id)}`, signal) as Promise<Lesson>
}

export function getCredits(signal: AbortSignal) {
  return getJson('/api/credits', signal) as Promise<Credit[]>
}

export function getAccount(signal?: AbortSignal) {
  return getJson('/api/account', signal) as Promise<{ username: string | null }>
}

/** Does not log in. */
export function createAccount(username: string, password: string) {
  return post('/api/account', JSON.stringify({ username, password }), 'application/json')
}

export function logIn(username: string, password: string) {
  return post('/api/login', new URLSearchParams({ username, password }))
}

export function logOut() {
  return post('/api/logout')
}

/** Everything that changes something needs the token from the cookie. Other sites cannot read it. */
async function post(path: string, body: BodyInit | null = null, contentType?: string) {
  // Any answer from the API brings the cookie, if the browser has lost it.
  if (csrfToken() === undefined) await getAccount()
  const headers = new Headers({ 'X-XSRF-TOKEN': csrfToken() ?? '' })
  if (contentType !== undefined) headers.set('Content-Type', contentType)
  const response = await fetch(path, { method: 'POST', headers, body })
  if (!response.ok) {
    const seconds = Number(response.headers.get('Retry-After'))
    throw new ApiError(response.status, seconds > 0 ? seconds : undefined)
  }
}

function csrfToken() {
  return /(?:^|; )XSRF-TOKEN=([^;]+)/.exec(document.cookie)?.[1]
}
