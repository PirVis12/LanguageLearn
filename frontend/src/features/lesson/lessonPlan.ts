import type { Exercise } from './exercises/exercise'
import { buildWord } from './exercises/buildWord'
import { chooseWord } from './exercises/chooseWord'
import { meet } from './exercises/meet'
import { readWord } from './exercises/readWord'
import { translate } from './exercises/translate'

/**
 * What a lesson consists of. Each round goes through all the words, and gives each word all the
 * exercises in that round. The first round keeps the order of the words, and later ones mix it.
 */
export const lessonPlan: Exercise[][] = [[meet, readWord], [chooseWord], [buildWord], [translate]]
