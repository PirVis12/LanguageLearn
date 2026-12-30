import { expect, it } from 'vitest'
import { deleteProgress, hasProgress, loadProgress, saveResult } from './progress'

it('a replay never takes stars away', () => {
  saveResult('read', 'food-1', 3)
  saveResult('read', 'food-1', 1)

  expect(loadProgress('read')['food-1']?.stars).toBe(3)
})

it('results for other lessons are kept', () => {
  saveResult('read', 'food-1', 2, new Date('2026-01-02T12:00:00Z'))
  saveResult('read', 'food-2', 1, new Date('2026-01-03T12:00:00Z'))

  expect(loadProgress('read')).toEqual({
    'food-1': { stars: 2, finishedOn: '2026-01-02' },
    'food-2': { stars: 1, finishedOn: '2026-01-03' },
  })
})

it('unreadable entries are left out without losing the rest', () => {
  const good = { stars: 2, finishedOn: '2026-01-02' }
  localStorage.setItem('languagelearn.progress', JSON.stringify({ good, bad: { stars: 9 } }))

  expect(loadProgress('read')).toEqual({ good })
})

it('broken storage gives empty progress', () => {
  localStorage.setItem('languagelearn.progress', '{')

  expect(loadProgress('read')).toEqual({})
})

it('deleting removes every result and keeps the language', async () => {
  localStorage.setItem('languagelearn.language', 'nb')
  saveResult('read', 'food-1', 2)
  saveResult('read', 'food-2', 1)
  saveResult('write', 'food-1', 3)
  await deleteProgress()

  expect(loadProgress('read')).toEqual({})
  expect(loadProgress('write')).toEqual({})
  expect(hasProgress()).toBe(false)
  expect(localStorage.getItem('languagelearn.language')).toBe('nb')
})

it('each map has its own stars', () => {
  expect(hasProgress()).toBe(false)
  saveResult('read', 'food-1', 3)
  saveResult('write', 'food-1', 1)

  expect(loadProgress('read')['food-1']?.stars).toBe(3)
  expect(loadProgress('write')['food-1']?.stars).toBe(1)
  expect(hasProgress()).toBe(true)
})

it('stars from version 1 belong to the reading map', () => {
  const stored = { 'food-1': { stars: 2, finishedOn: '2026-01-02' } }
  localStorage.setItem('languagelearn.progress', JSON.stringify(stored))

  expect(loadProgress('read')).toEqual(stored)
  expect(loadProgress('write')).toEqual({})
})
