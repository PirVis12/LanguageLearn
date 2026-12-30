import type { Word } from '../../shared/api'
import type { Exercise } from './exercises/exercise'

export interface Step {
  exercise: Exercise
  word: Word
  options: Word[]
}

export interface LessonState {
  steps: Step[]
  index: number
  mistakes: number
}

/** A missed question returns after this many other steps, or at the end if fewer are left. */
const RETRY_AFTER = 2

export function shuffle<T>(items: T[]): T[] {
  const result = [...items]
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    const swapped = result[i] as T
    result[i] = result[j] as T
    result[j] = swapped
  }
  return result
}

/** An exercise is left out if the lesson has too few words to choose from. */
export function startLesson(words: Word[], plan: Exercise[][]): LessonState {
  function stepFor(exercise: Exercise | undefined, word: Word): Step[] {
    if (!exercise || words.length < exercise.optionCount) return []
    if (exercise.optionCount === 0) return [{ exercise, word, options: [] }]
    const others = shuffle(words.filter((other) => other !== word))
    const options = shuffle([word, ...others.slice(0, exercise.optionCount - 1)])
    return [{ exercise, word, options }]
  }

  const steps = plan.flatMap((round, index) =>
    (index === 0 ? words : shuffle(words)).flatMap((word, turn) =>
      stepFor(round[turn % round.length], word),
    ),
  )
  return { steps, index: 0, mistakes: 0 }
}

/**
 * Goes to the next step. A wrong answer brings the question back later, in a new order. The first
 * question about a word also teaches it, so a wrong answer there does not count as a mistake.
 */
export function nextStep(state: LessonState, wasRight: boolean): LessonState {
  const step = state.steps[state.index]
  const next = { ...state, index: state.index + 1 }
  if (wasRight || !step) return next
  const steps = [...state.steps]
  steps.splice(next.index + RETRY_AFTER, 0, { ...step, options: shuffle(step.options) })
  const seenBefore = state.steps.slice(0, state.index).some(({ word }) => word === step.word)
  return { ...next, steps, mistakes: state.mistakes + (seenBefore ? 1 : 0) }
}

export function starsFor(mistakes: number): number {
  if (mistakes === 0) return 3
  return mistakes <= 2 ? 2 : 1
}
