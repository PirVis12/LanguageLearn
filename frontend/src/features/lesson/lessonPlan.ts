import type { Track } from '../../shared/track'
import type { Exercise } from './exercises/exercise'
import { buildWord } from './exercises/buildWord'
import { chooseWord } from './exercises/chooseWord'
import { meet } from './exercises/meet'
import { readWord } from './exercises/readWord'
import { translate } from './exercises/translate'

/**
 * What a lesson consists of on each map. Each round goes through all the words, and gives each word all the
 * exercises in that round. The first round keeps the order of the words, and later ones mix it.
 */
export const lessonPlans: Record<Track, Exercise[][]> = {
  read: [[meet, readWord], [chooseWord], [buildWord], [translate]],
  write: [[meet, buildWord], [chooseWord], [buildWord], [buildWord]],
}
