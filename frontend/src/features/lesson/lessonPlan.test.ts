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

it('lessons on the reading map use every kind of exercise', () => {
  const all = new Set(Object.values(lessonPlans).flat(2))

  expect(new Set(idsIn('read')).size).toBe(all.size)
})

it('lessons on the writing map are mostly about writing', () => {
  const writing = (id: string) => id === 'build-word'

  expect(idsIn('write').filter(writing).length).toBeGreaterThan(idsIn('write').length / 2)
  expect(idsIn('read').filter(writing).length).toBeLessThan(idsIn('read').length / 2)
})
