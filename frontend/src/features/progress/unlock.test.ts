import { expect, it } from 'vitest'
import { isOpen, nextLesson } from './unlock'

const lessons = ['one', 'two', 'three']
const result = (stars: number) => ({ stars, finishedOn: '2026-01-02' })

it('only the first lesson is open at the start', () => {
  expect(lessons.map((id) => isOpen(lessons, id, {}))).toEqual([true, false, false])
  expect(nextLesson(lessons, {})).toBe('one')
})

it('one star is not enough to open the next lesson', () => {
  expect(isOpen(lessons, 'two', { one: result(1) })).toBe(false)
  expect(nextLesson(lessons, { one: result(1) })).toBe('one')
})

it('two stars open the next lesson, and only that one', () => {
  const progress = { one: result(2) }
  expect(lessons.map((id) => isOpen(lessons, id, progress))).toEqual([true, true, false])
  expect(nextLesson(lessons, progress)).toBe('two')
})

it('a lesson that was finished before lessons could be locked stays open', () => {
  expect(isOpen(lessons, 'three', { three: result(1) })).toBe(true)
})

it('stays at the last lesson when everything is finished', () => {
  const progress = { one: result(2), two: result(3), three: result(2) }
  expect(nextLesson(lessons, progress)).toBe('three')
})
