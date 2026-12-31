import { expect, it } from 'vitest'
import { summarize } from './levels'

it('counts the pupils on a level', () => {
  expect(summarize([3, 2, 1, 0, 0])).toEqual({ done: 2, struggling: 1, notDone: 2, hard: false })
})

it.each([
  [[1, 1, 3, 2], true],
  [[1, 1, 0, 0, 0], true],
  [[1, 1, 3, 2, 2], false],
  // One pupil is not many, and a level that nobody has reached is not hard.
  [[1], false],
  [[1, 0], false],
  [[0, 0, 0], false],
  [[], false],
])('%j is hard: %s', (stars, hard) => {
  expect(summarize(stars).hard).toBe(hard)
})
