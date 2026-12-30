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

  constructor(status: number) {
    super(`The API answered with status ${status}`)
    this.status = status
  }
}

async function getJson(path: string, signal: AbortSignal): Promise<unknown> {
  const response = await fetch(path, { signal })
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
