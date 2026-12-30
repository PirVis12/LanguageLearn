import type { loadProgress } from './progress'

type Progress = ReturnType<typeof loadProgress>

export const STARS_TO_UNLOCK = 2

const starsOf = (progress: Progress, id: string | undefined) =>
  id === undefined ? 0 : (progress[id]?.stars ?? 0)

/** A lesson opens when the one before it has enough stars. A finished lesson never closes again. */
export function isOpen(lessonIds: string[], id: string, progress: Progress) {
  const index = lessonIds.indexOf(id)
  return (
    index === 0 ||
    starsOf(progress, id) > 0 ||
    starsOf(progress, lessonIds[index - 1]) >= STARS_TO_UNLOCK
  )
}

/** The first lesson that still needs stars, or the last one when all have enough. */
export function nextLesson(lessonIds: string[], progress: Progress) {
  return lessonIds.find((id) => starsOf(progress, id) < STARS_TO_UNLOCK) ?? lessonIds.at(-1) ?? ''
}
