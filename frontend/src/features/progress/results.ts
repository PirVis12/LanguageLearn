import type { StoredResult } from '../../shared/api'
import { tracks, type Track } from '../../shared/track'

export interface LessonResult {
  stars: number
  finishedOn: string
}

/** The result for each lesson on one map. */
export type Progress = Record<string, LessonResult>

function isResult(value: unknown): value is LessonResult {
  return (
    typeof value === 'object' &&
    value !== null &&
    'stars' in value &&
    (value.stars === 1 || value.stars === 2 || value.stars === 3) &&
    'finishedOn' in value &&
    typeof value.finishedOn === 'string' &&
    /^\d{4}-\d\d-\d\d$/.test(value.finishedOn) &&
    !Number.isNaN(Date.parse(value.finishedOn))
  )
}

/** The same rule as in ChildService, which refuses everything if one entry is wrong. */
const LESSON = /^[a-z0-9-]{1,50}$/

/** Entries that cannot be read are left out, so one bad entry does not lose the rest. */
export function toProgress(stored: unknown): Progress {
  if (typeof stored !== 'object' || stored === null) return {}
  return Object.fromEntries(
    Object.entries(stored).filter(
      (entry): entry is [string, LessonResult] => LESSON.test(entry[0]) && isResult(entry[1]),
    ),
  )
}

/** Keeps the most stars and the last date, so that nothing ever takes stars away. */
export function best(a: Progress, b: Progress): Progress {
  const result = { ...a }
  for (const [id, { stars, finishedOn }] of Object.entries(b)) {
    const before = result[id]
    result[id] = {
      stars: Math.max(stars, before?.stars ?? 0),
      finishedOn: before && before.finishedOn > finishedOn ? before.finishedOn : finishedOn,
    }
  }
  return result
}

export type AllMaps = Record<Track, Progress>

export function onEachMap(progress: (track: Track) => Progress): AllMaps {
  return Object.fromEntries(tracks.map((track) => [track, progress(track)])) as AllMaps
}

export function toList(maps: AllMaps): StoredResult[] {
  return tracks.flatMap((track) =>
    Object.entries(maps[track]).map(([lessonId, result]) => ({ track, lessonId, ...result })),
  )
}

export function fromList(list: StoredResult[]): AllMaps {
  return onEachMap((track) =>
    toProgress(
      Object.fromEntries(
        list
          .filter((result) => result.track === track)
          .map(({ lessonId, stars, finishedOn }) => [lessonId, { stars, finishedOn }]),
      ),
    ),
  )
}
