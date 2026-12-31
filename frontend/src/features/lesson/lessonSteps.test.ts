import { describe, expect, it } from 'vitest'
import type { Word } from '../../shared/api'
import type { Exercise } from './exercises/exercise'
import type { LessonPlan } from './lessonPlan'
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
const ask: Exercise = { id: 'ask', optionCount: 3, View }
const all: Exercise = { id: 'all', optionCount: 'all', View }

const words = ['a', 'b', 'c', 'd', 'e'].map((id) => word(id))
const once: LessonPlan = { exercises: [ask], again: 0, together: [], earlier: 0 }
const start = (plan = once, own = words) => startLesson({ words: own, earlier: [] }, plan)

describe('startLesson', () => {
  it('offers different options that include the answer', () => {
    const { steps } = start()

    expect(steps).toHaveLength(5)
    for (const step of steps) {
      expect(new Set(step.options).size).toBe(3)
      expect(step.options).toContain(step.word)
    }
  })

  it('leaves out an exercise when there are too few words', () => {
    expect(start({ ...once, together: [all] }, words.slice(0, 2)).steps).toEqual([])
  })
})

describe('nextStep', () => {
  it('goes on after a right answer', () => {
    const lesson = start()

    expect(nextStep(lesson, true)).toEqual({ ...lesson, index: 1 })
  })

  it('brings a missed question back after two other steps', () => {
    const lesson = start()
    const next = nextStep(lesson, false)

    expect(next.steps).toHaveLength(6)
    expect(next.steps[3]?.word).toBe(lesson.steps[0]?.word)
    expect(new Set(next.steps[3]?.options)).toEqual(new Set(lesson.steps[0]?.options))
  })

  it('counts a mistake only when the word has been in the lesson before', () => {
    const lesson = start()
    const guessed = nextStep(lesson, false)
    expect(guessed.mistakes).toBe(0)

    const again = nextStep(nextStep(guessed, true), true)
    expect(again.steps[again.index]?.word).toBe(lesson.steps[0]?.word)
    expect(nextStep(again, false).mistakes).toBe(1)
  })

  it('does not bring it back next to another question about the same word', () => {
    const [a, b, c, d] = start().steps
    if (!a || !b || !c || !d) throw new Error('missing steps')
    const next = nextStep({ steps: [a, b, c, a, d, b, c], index: 0, mistakes: 0 }, false)

    const order = next.steps.map((step) => step.word)
    expect(order).toHaveLength(8)
    order.forEach((one, index) => {
      expect(one).not.toBe(order[index + 1])
    })
  })

  it('finds an earlier place when the other question about the word is the last one', () => {
    const [a, b, c] = start().steps
    if (!a || !b || !c) throw new Error('missing steps')
    const next = nextStep({ steps: [a, b, c, a], index: 0, mistakes: 0 }, false)

    expect(next.steps.map((step) => step.word)).toEqual([a, b, a, c, a].map((step) => step.word))
  })

  it('counts one mistake for an exercise about all the words, which does not come back', () => {
    const lesson = start({ ...once, together: [all] })
    const next = nextStep({ ...lesson, index: 5 }, false)

    expect(next).toEqual({ ...lesson, index: 6, mistakes: 1 })
  })

  it('brings a missed question back even when it was the last step', () => {
    const last = { ...start(), index: 4 }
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
