import type { Word } from '../../shared/api'

export type Step =
  { kind: 'meet' | 'say'; word: Word } | { kind: 'hear' | 'see'; word: Word; options: Word[] }

export interface LessonState {
  steps: Step[]
  index: number
  mistakes: number
}

const OPTIONS = 3
/** A missed question returns after this many other steps, or at the end if fewer are left. */
const RETRY_AFTER = 2

export function shuffle<T>(items: T[], random: () => number): T[] {
  const result = [...items]
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    const swapped = result[i] as T
    result[i] = result[j] as T
    result[j] = swapped
  }
  return result
}

/** Each word is met and heard, then all are matched to their sounds, then all are said. */
export function startLesson(words: Word[], random: () => number = Math.random): LessonState {
  const withSound = words.filter((word) => word.audioUrl !== null)
  const canAsk = withSound.length >= OPTIONS

  function ask(kind: 'hear' | 'see', word: Word): Step {
    const others = shuffle(
      withSound.filter((other) => other.id !== word.id),
      random,
    ).slice(0, OPTIONS - 1)
    return { kind, word, options: shuffle([word, ...others], random) }
  }

  const meetAndHear = words.flatMap((word): Step[] => {
    const meet: Step = { kind: 'meet', word }
    return canAsk && word.audioUrl !== null ? [meet, ask('hear', word)] : [meet]
  })
  const see = canAsk ? shuffle(withSound, random).map((word) => ask('see', word)) : []
  const say = shuffle(words, random).map((word): Step => ({ kind: 'say', word }))
  return { steps: [...meetAndHear, ...see, ...say], index: 0, mistakes: 0 }
}

/** Goes to the next step. A wrong answer brings the question back later. */
export function nextStep(state: LessonState, wasRight: boolean): LessonState {
  const step = state.steps[state.index]
  const next = { ...state, index: state.index + 1 }
  if (wasRight || !step) return next
  const steps = [...state.steps]
  steps.splice(next.index + RETRY_AFTER, 0, step)
  return { ...next, steps, mistakes: state.mistakes + 1 }
}

export function starsFor(mistakes: number): number {
  if (mistakes === 0) return 3
  return mistakes <= 2 ? 2 : 1
}
