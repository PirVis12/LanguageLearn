import type { Track } from '../../shared/track'
import type { Exercise } from './exercises/exercise'
import { buildWord } from './exercises/buildWord'
import { chooseWord } from './exercises/chooseWord'
import { readWord } from './exercises/readWord'
import { translate } from './exercises/translate'

/**
 * What a lesson consists of on each map. The reading map never asks the child to write, and the
 * writing map asks for nothing else.
 *
 * Each round asks about every word once, and the words take turns between the exercises in that
 * round. So a lesson has one question per word in each round, and another exercise in a round does
 * not make it longer. The first round keeps the order of the words, and later ones mix it.
 */
export const lessonPlans: Record<Track, Exercise[][]> = {
  read: [[readWord], [chooseWord, translate]],
  write: [[buildWord], [buildWord]],
}
