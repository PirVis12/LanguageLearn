import type { Lesson, Word } from '../../shared/api'
import type { Exercise } from './exercises/exercise'
import type { LessonPlan } from './lessonPlan'

export interface Step {
  exercise: Exercise
  /** The first of the options when the exercise is about all of them. */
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

const random = (below: number) => Math.floor(Math.random() * below)

export function shuffle<T>(items: T[]): T[] {
  const result = [...items]
  for (let i = result.length - 1; i > 0; i--) {
    const j = random(i + 1)
    const swapped = result[i] as T
    result[i] = result[j] as T
    result[j] = swapped
  }
  return result
}

/** What is asked about one word. An exercise is left out if there are too few words for it. */
function stepFor(exercise: Exercise | undefined, word: Word, others: Word[]): Step[] {
  if (!exercise || exercise.optionCount === 'all' || others.length < exercise.optionCount) return []
  const wrong = shuffle(others.filter((other) => other !== word))
  return [{ exercise, word, options: shuffle([word, ...wrong.slice(0, exercise.optionCount - 1)]) }]
}

function stepForAll(exercise: Exercise, words: Word[]): Step[] {
  const [word] = words
  // With one or two words there is nothing to find out.
  return word && words.length > 2 ? [{ exercise, word, options: shuffle(words) }] : []
}

function isAbout(step: Step | undefined, word: Word) {
  return step !== undefined && step.exercise.optionCount !== 'all' && step.word === word
}

/**
 * Everything is in a random order, so that a child has to read and cannot remember the way through.
 * But each word is asked about once before any of them comes again, and never twice in a row.
 */
export function startLesson(
  { words, earlier }: Pick<Lesson, 'words' | 'earlier'>,
  plan: LessonPlan,
): LessonState {
  const { exercises } = plan
  const start = random(exercises.length)
  const exerciseFor = (turn: number) => exercises[(start + turn) % exercises.length]

  const first = shuffle(words)
  const opening = first.flatMap((word, turn) => stepFor(exerciseFor(turn), word, words))

  // The wrong options are from the same lesson as the word. Others can be too much like it.
  const repeated = shuffle(
    earlier
      .filter((lesson) =>
        exercises.every(({ optionCount }) => lesson.length >= Number(optionCount)),
      )
      .flatMap((lesson) => lesson.map((word) => ({ word, lesson }))),
  ).slice(0, plan.earlier)

  const again = shuffle(first.map((word, turn) => ({ word, turn }))).slice(
    0,
    plan.again + plan.earlier - repeated.length,
  )
  const rest = shuffle([
    ...again.flatMap(({ word, turn }) =>
      stepFor(plan.againWith ?? exerciseFor(turn + 1), word, words),
    ),
    ...plan.together.flatMap((exercise) => stepForAll(exercise, words)),
  ])
  const [next] = rest
  const last = opening.at(-1)
  if (next && last && isAbout(next, last.word) && rest.length > 1) {
    const other = 1 + random(rest.length - 1)
    rest[0] = rest[other] as Step
    rest[other] = next
  }

  const steps = [...opening, ...rest]
  repeated.forEach(({ word, lesson }, turn) => {
    steps.splice(random(steps.length + 1), 0, ...stepFor(exerciseFor(turn), word, lesson))
  })
  return { steps, index: 0, mistakes: 0 }
}

/** After a few other steps if possible, and not next to another question about the same word. */
function placeForRetry(steps: Step[], next: number, word: Word) {
  const best = Math.min(next + RETRY_AFTER, steps.length)
  const isFree = (place: number) => !isAbout(steps[place - 1], word) && !isAbout(steps[place], word)
  for (let place = best; place <= steps.length; place++) if (isFree(place)) return place
  for (let place = best - 1; place > next; place--) if (isFree(place)) return place
  return steps.length
}

/**
 * Goes to the next step. A wrong answer brings the question back later, in a new order. The first
 * question about a word also teaches it, so a wrong answer there does not count as a mistake.
 */
export function nextStep(state: LessonState, wasRight: boolean): LessonState {
  const step = state.steps[state.index]
  const next = { ...state, index: state.index + 1 }
  if (wasRight || !step) return next
  if (step.exercise.optionCount === 'all') return { ...next, mistakes: state.mistakes + 1 }

  const { word } = step
  const steps = [...state.steps]
  steps.splice(placeForRetry(steps, next.index, word), 0, {
    ...step,
    options: shuffle(step.options),
  })
  const seenBefore = state.steps.slice(0, state.index).some((before) => isAbout(before, word))
  return { ...next, steps, mistakes: state.mistakes + (seenBefore ? 1 : 0) }
}

export function starsFor(mistakes: number): number {
  if (mistakes === 0) return 3
  return mistakes <= 2 ? 2 : 1
}
