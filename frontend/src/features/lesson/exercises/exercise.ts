import type { ComponentType } from 'react'
import type { Word } from '../../../shared/api'

export interface ExerciseProps {
  word: Word
  /** The word itself and wrong alternatives, in random order. */
  options: Word[]
  /**
   * Call once. After a wrong answer the exercise comes back later in the lesson, except when it is
   * about all the words. Then the child puts it right before going on.
   */
  onNext: (wasRight: boolean) => void
}

/**
 * One kind of task. To add one, make a file in this folder and put it in lessonPlan.ts. Nothing
 * else in the lesson needs to know about it.
 */
export interface Exercise {
  id: string
  /** How many words the child chooses between, or 'all' when it is about the whole lesson. */
  optionCount: number | 'all'
  View: ComponentType<ExerciseProps>
}
