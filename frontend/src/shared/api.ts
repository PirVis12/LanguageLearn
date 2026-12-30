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
  return send('POST', '/api/account', { username, password })
}

export function logIn(username: string, password: string) {
  return send('POST', '/api/login', new URLSearchParams({ username, password }))
}

export function logOut() {
  return send('POST', '/api/logout')
}

/** A child on the account. Nothing more than this is stored, except the stars. */
export interface Child {
  id: number
  nickname: string
  animal: string
}

export interface StoredResult {
  track: string
  lessonId: string
  stars: number
  finishedOn: string
}

export function getChildren(signal?: AbortSignal) {
  return getJson('/api/children', signal) as Promise<Child[]>
}

export async function addChild(nickname: string, animal: string) {
  const response = await send('POST', '/api/children', { nickname, animal })
  return response.json() as Promise<Child>
}

export function changeChild({ id, nickname, animal }: Child) {
  return send('PUT', `/api/children/${String(id)}`, { nickname, animal })
}

export function removeChild(id: number) {
  return send('DELETE', `/api/children/${String(id)}`)
}

export function getResults(child: number) {
  return getJson(`/api/children/${String(child)}/results`) as Promise<StoredResult[]>
}

export function sendResults(child: number, results: StoredResult[]) {
  return send('POST', `/api/children/${String(child)}/results`, results)
}

export function removeResults(child: number) {
  return send('DELETE', `/api/children/${String(child)}/results`)
}

/** Everything that changes something needs the token from the cookie. Other sites cannot read it. */
async function send(method: string, path: string, body?: object) {
  // Any answer from the API brings the cookie, if the browser has lost it.
  if (csrfToken() === undefined) await getAccount()
  const headers = new Headers({ 'X-XSRF-TOKEN': csrfToken() ?? '' })
  const isForm = body instanceof URLSearchParams
  if (body && !isForm) headers.set('Content-Type', 'application/json')
  const response = await fetch(path, {
    method,
    headers,
    body: body && !isForm ? JSON.stringify(body) : (body ?? null),
  })
  if (!response.ok) {
    const seconds = Number(response.headers.get('Retry-After'))
    throw new ApiError(response.status, seconds > 0 ? seconds : undefined)
  }
  return response
}

function csrfToken() {
  return /(?:^|; )XSRF-TOKEN=([^;]+)/.exec(document.cookie)?.[1]
}
