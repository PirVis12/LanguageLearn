import { STARS_TO_UNLOCK } from '../progress/unlock'

/** How the class is doing on one level. */
export interface Summary {
  /** With enough stars to go on. */
  done: number
  /** Finished it, but needs more stars to go on. */
  struggling: number
  notDone: number
  /** At least half of those who have finished it need more stars, and it is more than one pupil. */
  hard: boolean
}

/** One number for each pupil, and 0 for those who have not finished the level. */
export function summarize(stars: number[]): Summary {
  const done = stars.filter((count) => count >= STARS_TO_UNLOCK).length
  const notDone = stars.filter((count) => count === 0).length
  const struggling = stars.length - done - notDone
  return { done, struggling, notDone, hard: struggling >= 2 && struggling >= done }
}
