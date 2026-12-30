import { describe, expect, it } from 'vitest'
import type { Word } from '../../shared/api'
import type { Exercise } from './exercises/exercise'
import { nextStep, starsFor, startLesson } from './lessonSteps'

function word(id: string): Word {
  return {
    id,
    tamil: id,
    latin: id,
    meaning: { nb: id, en: id },
    pictureUrl: `/${id}.jpg`,
    hint: null,
    approved: true,
  }
}

const View = () => null
const show: Exercise = { id: 'show', optionCount: 0, View }
const ask: Exercise = { id: 'ask', optionCount: 3, View }

const words = ['a', 'b', 'c', 'd', 'e'].map((id) => word(id))

describe('startLesson', () => {
  it('gives each word all exercises in a round before the next word', () => {
    const { steps } = startLesson(words.slice(0, 3), [[show, ask], [show]])

    expect(steps.slice(0, 6).map((step) => `${step.word.id} ${step.exercise.id}`)).toEqual([
      'a show',
      'a ask',
      'b show',
      'b ask',
      'c show',
      'c ask',
    ])
    expect(
      steps
        .slice(6)
        .map((step) => step.word.id)
        .sort(),
    ).toEqual(['a', 'b', 'c'])
  })

  it('offers different options that include the answer', () => {
    const { steps } = startLesson(words, [[ask]])

    expect(steps).toHaveLength(5)
    for (const step of steps) {
      expect(new Set(step.options).size).toBe(3)
      expect(step.options).toContain(step.word)
    }
  })

  it('leaves out an exercise when there are too few words', () => {
    const { steps } = startLesson(words.slice(0, 2), [[show, ask]])

    expect(steps.map((step) => step.exercise)).toEqual([show, show])
  })
})

describe('nextStep', () => {
  it('goes on after a right answer', () => {
    const start = startLesson(words, [[ask]])

    expect(nextStep(start, true)).toEqual({ ...start, index: 1 })
  })

  it('brings a missed question back after two other steps', () => {
    const start = startLesson(words, [[ask]])
    const next = nextStep(start, false)

    expect(next.mistakes).toBe(1)
    expect(next.steps).toHaveLength(6)
    expect(next.steps[3]?.word).toBe(start.steps[0]?.word)
    expect(new Set(next.steps[3]?.options)).toEqual(new Set(start.steps[0]?.options))
  })

  it('brings a missed question back even when it was the last step', () => {
    const last = { ...startLesson(words, [[ask]]), index: 4 }
    const next = nextStep(last, false)

    expect(next.steps[next.index]?.word).toBe(last.steps[4]?.word)
  })
})

it.each([
  [0, 3],
  [1, 2],
  [2, 2],
  [3, 1],
  [20, 1],
])('%i mistakes give %i stars', (mistakes, stars) => {
  expect(starsFor(mistakes)).toBe(stars)
})
