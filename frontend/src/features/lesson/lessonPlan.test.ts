import { expect, it } from 'vitest'
import type { Word } from '../../shared/api'
import { lessonPlans } from './lessonPlan'
import { startLesson, type LessonState, type Step } from './lessonSteps'

const word = (id: string): Word => ({
  id,
  tamil: id,
  latin: id,
  meaning: { nb: id, en: id },
  pictureUrl: `/${id}.jpg`,
  hint: null,
  approved: true,
})
const five = (name: string) => [1, 2, 3, 4, 5].map((n) => word(`${name}${String(n)}`))
const words = five('new')
const earlier = [five('one'), five('two')]

const isPairs = (step: Step) => step.exercise.id === 'match-pairs'
const about = ({ steps }: LessonState, one: Word) =>
  steps.filter((step) => step.word === one && !isPairs(step))

/** The order is random, so every rule is checked on many lessons. */
const lessons = (track: keyof typeof lessonPlans, before = earlier) =>
  Array.from({ length: 200 }, () => startLesson({ words, earlier: before }, lessonPlans[track]))

it('different exercises have different ids', () => {
  const exercises = new Set(
    Object.values(lessonPlans).flatMap((plan) => [
      ...plan.exercises,
      ...plan.together,
      ...(plan.againWith ? [plan.againWith] : []),
    ]),
  )

  expect(new Set([...exercises].map((exercise) => exercise.id)).size).toBe(exercises.size)
})

it.each([
  ['read', earlier],
  ['read', []],
  // Too few words to choose between, because the others are not approved.
  ['read', [five('one').slice(0, 2)]],
  ['write', earlier],
] as const)(
  'a lesson on the %s map has ten questions, and never the same word twice in a row',
  (track, before) => {
    for (const { steps } of lessons(track, [...before])) {
      expect(steps).toHaveLength(10)
      steps.forEach((step, index) => {
        const next = steps[index + 1]
        if (next && !isPairs(step) && !isPairs(next)) expect(next.word).not.toBe(step.word)
      })
    }
  },
)

it('a lesson on the reading map asks in both directions, and brings back two earlier words', () => {
  for (const lesson of lessons('read')) {
    const kinds = words.map((one) => about(lesson, one).map((step) => step.exercise.id))
    expect(kinds.map((kind) => kind.length).sort()).toEqual([1, 1, 1, 2, 2])
    for (const kind of kinds) expect(new Set(kind).size).toBe(kind.length)

    const repeated = lesson.steps.filter((step) => !words.includes(step.word))
    expect(new Set(repeated.map((step) => step.word)).size).toBe(2)
    for (const { word: one, options } of repeated) {
      const home = earlier.find((before) => before.includes(one))
      expect(options.every((option) => home?.includes(option))).toBe(true)
    }
  }
})

it('the pairs come after every word has been asked about', () => {
  for (const lesson of lessons('read')) {
    const place = lesson.steps.findIndex(isPairs)
    expect(new Set(lesson.steps[place]?.options)).toEqual(new Set(words))
    for (const one of words) {
      expect(lesson.steps.findIndex((step) => step.word === one)).toBeLessThan(place)
    }
  }
})

it.each(['read', 'write'] as const)('lessons on the %s map are not in the same order', (track) => {
  const orders = lessons(track).map(({ steps }) => steps.map((step) => step.word.id).join())

  expect(new Set(orders).size).toBeGreaterThan(150)
})

it('only the writing map asks the child to write, and it asks for nothing else', () => {
  const kinds = (track: keyof typeof lessonPlans) =>
    new Set(lessons(track).flatMap(({ steps }) => steps.map((step) => step.exercise.id)))

  expect(kinds('read')).toEqual(new Set(['read-word', 'choose-word', 'match-pairs']))
  expect(kinds('write')).toEqual(new Set(['build-word', 'remember-word']))
})

it('a word is written from memory only after it has been written with help', () => {
  for (const lesson of lessons('write')) {
    for (const one of words) {
      expect(about(lesson, one).map((step) => step.exercise.id)).toEqual([
        'build-word',
        'remember-word',
      ])
    }
  }
})
