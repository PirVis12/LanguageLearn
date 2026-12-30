import { expect, it } from 'vitest'
import type { Word } from '../../shared/api'
import { lessonPlans } from './lessonPlan'
import { startLesson } from './lessonSteps'

const words = ['a', 'b', 'c', 'd', 'e'].map((id): Word => ({
  id,
  tamil: id,
  latin: id,
  meaning: { nb: id, en: id },
  pictureUrl: `/${id}.jpg`,
  hint: null,
  approved: true,
}))

const idsIn = (track: keyof typeof lessonPlans) =>
  startLesson(words, lessonPlans[track]).steps.map((step) => step.exercise.id)

it('different exercises have different ids', () => {
  const exercises = new Set(Object.values(lessonPlans).flat(2))

  expect(new Set([...exercises].map((exercise) => exercise.id)).size).toBe(exercises.size)
})

it.each(['read', 'write'] as const)(
  'a lesson on the %s map asks about each word twice',
  (track) => {
    const { steps } = startLesson(words, lessonPlans[track])

    expect(steps).toHaveLength(10)
    for (const word of words) expect(steps.filter((step) => step.word === word)).toHaveLength(2)
  },
)

it('lessons on the reading map never ask the child to write', () => {
  expect(new Set(idsIn('read'))).toEqual(new Set(['read-word', 'choose-word', 'translate']))
})

it('the second question about a word is of another kind than the first, on the reading map', () => {
  const { steps } = startLesson(words, lessonPlans.read)

  for (const word of words) {
    const kinds = steps.filter((step) => step.word === word).map((step) => step.exercise.id)
    expect(new Set(kinds).size).toBe(2)
  }
})

it('lessons on the writing map are mostly about writing', () => {
  const writing = idsIn('write').filter((id) => id === 'build-word')

  expect(writing.length).toBeGreaterThan(idsIn('write').length / 2)
})
