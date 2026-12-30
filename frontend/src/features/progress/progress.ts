const KEY = 'languagelearn.progress'

export interface LessonResult {
  stars: number
  finishedOn: string
}

type Progress = Record<string, LessonResult>

function isResult(value: unknown): value is LessonResult {
  return (
    typeof value === 'object' &&
    value !== null &&
    'stars' in value &&
    (value.stars === 1 || value.stars === 2 || value.stars === 3) &&
    'finishedOn' in value &&
    typeof value.finishedOn === 'string'
  )
}

/** Entries that cannot be read are left out, so one bad entry does not lose the rest. */
export function loadProgress(): Progress {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(KEY) ?? '{}')
    if (typeof stored !== 'object' || stored === null) return {}
    return Object.fromEntries(
      Object.entries(stored).filter((entry): entry is [string, LessonResult] => isResult(entry[1])),
    )
  } catch {
    return {}
  }
}

/** Keeps the best result, so that a replay never takes stars away. */
export function saveResult(lessonId: string, stars: number, today = new Date()) {
  const progress = loadProgress()
  const best = Math.max(stars, progress[lessonId]?.stars ?? 0)
  progress[lessonId] = { stars: best, finishedOn: today.toISOString().slice(0, 10) }
  localStorage.setItem(KEY, JSON.stringify(progress))
}

export function deleteProgress() {
  localStorage.removeItem(KEY)
}
