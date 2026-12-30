import { expect, it } from 'vitest'
import { lessonPlans } from './lessonPlan'

const idsIn = (track: keyof typeof lessonPlans) =>
  lessonPlans[track].flat().map((exercise) => exercise.id)

it('different exercises have different ids', () => {
  const exercises = new Set(Object.values(lessonPlans).flat(2))

  expect(new Set([...exercises].map((exercise) => exercise.id)).size).toBe(exercises.size)
})

it('every lesson starts with meeting the words', () => {
  for (const plan of Object.values(lessonPlans)) expect(plan[0]?.[0]?.id).toBe('meet')
})

it('lessons on the writing map are mostly about writing', () => {
  const writing = (id: string) => id === 'build-word'

  expect(idsIn('write').filter(writing).length).toBeGreaterThan(idsIn('write').length / 2)
  expect(idsIn('read').filter(writing)).toHaveLength(1)
})
