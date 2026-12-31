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
  /** The words of each lesson before this one. */
  earlier: Word[][]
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

let firstToken: Promise<unknown> | undefined

/**
 * Every request without the token cookie gets a new one. When a page sent several at the same time,
 * Firefox could go on showing us another token than it sent, and refuse to save anything. So the
 * first request of a new visitor goes alone, and the others wait for it.
 */
async function waitForToken() {
  if (csrfToken() !== undefined) return
  firstToken ??= fetch('/api/account')
    .catch(() => undefined)
    .finally(() => {
      firstToken = undefined
    })
  await firstToken
}

async function getJson(path: string, signal?: AbortSignal): Promise<unknown> {
  await waitForToken()
  const response = await fetch(path, signal ? { signal } : {})
  if (!response.ok) throw new ApiError(response.status)
  return response.json()
}

export function getThemes(signal?: AbortSignal) {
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

/** The same as AccountData in the backend: everything that is stored about the account. */
export interface AccountData {
  username: string
  createdAt: string
  logins: { since: string; lastUsed: string }[]
  children: {
    nickname: string
    animal: string
    results: StoredResult[]
    classroom: { name: string; teacher: string; accepted: boolean } | null
  }[]
  classrooms: { name: string; code: string; createdAt: string; pupils: number }[]
}

export function getAccountData(signal?: AbortSignal) {
  return getJson('/api/account/data', signal) as Promise<AccountData>
}

/** Logs out everywhere else. The status is 422 when the old password is wrong. */
export function changePassword(password: string, newPassword: string) {
  return send('PUT', '/api/account/password', { password, newPassword })
}

/** The status is 422 when the password is wrong. */
export function deleteAccount(password: string) {
  return send('POST', '/api/account/delete', { password })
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

/** A classroom as its teacher sees it. */
export interface Classroom {
  id: number
  name: string
  code: string
  pupils: Pupil[]
}

export interface Pupil {
  childId: number
  nickname: string
  animal: string
  /** Whether the teacher has said yes. */
  accepted: boolean
}

/** The classroom of a child as the parent sees it. */
export interface Membership {
  childId: number
  classroom: string
  teacher: string
  accepted: boolean
}

export function getClassrooms(signal?: AbortSignal) {
  return getJson('/api/classrooms', signal) as Promise<Classroom[]>
}

/** Only for pupils who are accepted, and only lessons they have finished. */
export interface PupilResult {
  childId: number
  track: string
  lessonId: string
  stars: number
}

export function getPupilResults(classroom: number) {
  return getJson(`/api/classrooms/${String(classroom)}/results`) as Promise<PupilResult[]>
}

export function addClassroom(name: string) {
  return send('POST', '/api/classrooms', { name })
}

export function renameClassroom(id: number, name: string) {
  return send('PUT', `/api/classrooms/${String(id)}`, { name })
}

export function removeClassroom(id: number) {
  return send('DELETE', `/api/classrooms/${String(id)}`)
}

/** The old code stops working. */
export function changeCode(id: number) {
  return send('POST', `/api/classrooms/${String(id)}/code`)
}

export function acceptPupil(classroom: number, child: number) {
  return send('PUT', `/api/classrooms/${String(classroom)}/pupils/${String(child)}`)
}

/** Also to say no. */
export function removePupil(classroom: number, child: number) {
  return send('DELETE', `/api/classrooms/${String(classroom)}/pupils/${String(child)}`)
}

export function getMemberships(signal?: AbortSignal) {
  return getJson('/api/children/classrooms', signal) as Promise<Membership[]>
}

/** What a code belongs to. The status is 404 when no classroom has it. */
export async function findClassroom(code: string) {
  const response = await send('POST', '/api/classrooms/find', { code })
  return response.json() as Promise<{ classroom: string; teacher: string }>
}

export function askToJoin(child: number, code: string) {
  return send('PUT', `/api/children/${String(child)}/classroom`, { code })
}

export function leaveClassroom(child: number) {
  return send('DELETE', `/api/children/${String(child)}/classroom`)
}

/** Everything that changes something needs the token from the cookie. Other sites cannot read it. */
async function send(method: string, path: string, body?: object) {
  await waitForToken()
  let response = await sendOnce(method, path, body)
  if (response.status === 403) {
    // The token was replaced after it was read, for example by a login in another tab. The API refuses
    // before it does anything, so it is safe to try again.
    await getAccount()
    response = await sendOnce(method, path, body)
  }
  if (!response.ok) {
    const seconds = Number(response.headers.get('Retry-After'))
    throw new ApiError(response.status, seconds > 0 ? seconds : undefined)
  }
  return response
}

function sendOnce(method: string, path: string, body?: object) {
  const headers = new Headers({ 'X-XSRF-TOKEN': csrfToken() ?? '' })
  const isForm = body instanceof URLSearchParams
  if (body && !isForm) headers.set('Content-Type', 'application/json')
  return fetch(path, {
    method,
    headers,
    body: body && !isForm ? JSON.stringify(body) : (body ?? null),
  })
}

function csrfToken() {
  return /(?:^|; )XSRF-TOKEN=([^;]+)/.exec(document.cookie)?.[1]
}
