import { expect, it } from 'vitest'
import { deleteProgress, loadProgress, saveResult } from './progress'

it('a replay never takes stars away', () => {
  saveResult('food-1', 3)
  saveResult('food-1', 1)

  expect(loadProgress()['food-1']?.stars).toBe(3)
})

it('results for other lessons are kept', () => {
  saveResult('food-1', 2, new Date('2026-01-02T12:00:00Z'))
  saveResult('food-2', 1, new Date('2026-01-03T12:00:00Z'))

  expect(loadProgress()).toEqual({
    'food-1': { stars: 2, finishedOn: '2026-01-02' },
    'food-2': { stars: 1, finishedOn: '2026-01-03' },
  })
})

it('unreadable entries are left out without losing the rest', () => {
  const good = { stars: 2, finishedOn: '2026-01-02' }
  localStorage.setItem('languagelearn.progress', JSON.stringify({ good, bad: { stars: 9 } }))

  expect(loadProgress()).toEqual({ good })
})

it('broken storage gives empty progress', () => {
  localStorage.setItem('languagelearn.progress', '{')

  expect(loadProgress()).toEqual({})
})

it('deleting removes every result and keeps the language', () => {
  localStorage.setItem('languagelearn.language', 'nb')
  saveResult('food-1', 2)
  saveResult('food-2', 1)
  deleteProgress()

  expect(loadProgress()).toEqual({})
  expect(localStorage.getItem('languagelearn.language')).toBe('nb')
})
