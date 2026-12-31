import type { Track } from '../../shared/track'
import type { Exercise } from './exercises/exercise'
import { buildWord } from './exercises/buildWord'
import { chooseWord } from './exercises/chooseWord'
import { matchPairs } from './exercises/matchPairs'
import { readWord } from './exercises/readWord'
import { rememberWord } from './exercises/rememberWord'

export interface LessonPlan {
  /** The words take turns between these. A word that is asked about again gets the next one. */
  exercises: Exercise[]
  /** How many of the words are asked about a second time. */
  again: number
  /** What they get the second time, if it is something else than the next of the exercises. */
  againWith?: Exercise
  /** About all the words at once, after each of them has been asked about. */
  together: Exercise[]
  /** How many words from earlier lessons come back. If there are fewer, `again` is higher. */
  earlier: number
}

/**
 * What a lesson consists of on each map. The reading map never asks the child to write, and the
 * writing map asks for nothing else. With five words, both have ten questions.
 */
export const lessonPlans: Record<Track, LessonPlan> = {
  read: { exercises: [readWord, chooseWord], again: 2, together: [matchPairs], earlier: 2 },
  write: { exercises: [buildWord], again: 5, againWith: rememberWord, together: [], earlier: 0 },
}
