import type { ComponentType } from 'react'
import type { Word } from '../../../shared/api'

export interface ExerciseProps {
  word: Word
  /** The word itself and wrong alternatives, in random order. Empty when optionCount is 0. */
  options: Word[]
  /** Call once. After a wrong answer the exercise comes back later in the lesson. */
  onNext: (wasRight: boolean) => void
}

/**
 * One kind of task. To add one, make a file in this folder and put it in lessonPlan.ts. Nothing
 * else in the lesson needs to know about it.
 */
export interface Exercise {
  id: string
  /** How many words the exercise needs, counting the right one. 0 when it needs no others. */
  optionCount: number
  View: ComponentType<ExerciseProps>
}
