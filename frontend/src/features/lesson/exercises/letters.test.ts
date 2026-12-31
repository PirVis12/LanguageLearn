import { expect, it } from 'vitest'
import type { Word } from '../../../shared/api'
import { alikeTo } from './alike'
import { lettersOf, manyExtraLetters, rightLetters, startOf } from './letters'

// Checks how the script is divided, not whether the words are right.
it.each([
  ['பால்', ['பா', 'ல்']],
  ['சோறு', ['சோ', 'று']],
  ['தண்ணி', ['த', 'ண்', 'ணி']],
])('%s is divided into letters', (word, letters) => {
  expect(lettersOf(word)).toEqual(letters)
})

it('the start of a word is as short as possible, but fits only that word', () => {
  expect(startOf('பால்', [])).toBe('பா')
  expect(startOf('பால்', ['சோறு', 'பால்'])).toBe('பா')
  expect(startOf('abc', ['axc'])).toBe('ab')
})

it('the start of a word is never the whole word', () => {
  expect(startOf('பா', [])).toBeNull()
  expect(startOf('abc', ['abd'])).toBeNull()
  expect(startOf('ab', ['abc'])).toBeNull()
})

it.each([
  ['all right', 'abc', 'abc', '✓✓✓'],
  ['one is wrong', 'axc', 'abc', '✓✗✓'],
  ['one is missing', 'ac', 'abc', '✓✓'],
  ['one too many', 'xabc', 'abc', '✗✓✓✓'],
  ['the same letter twice', 'aab', 'ab', '✓✗✓'],
  ['two have changed places', 'ba', 'ab', '✓✗'],
  ['nothing is right', 'xy', 'abc', '✗✗'],
])('shows which letters are right: %s', (_, written, word, marks) => {
  const right = rightLetters(Array.from(written), Array.from(word))
  // When several answers are as good, only the number matters.
  expect(right.filter(Boolean)).toHaveLength(Array.from(marks).filter((m) => m === '✓').length)
  if (!['aab', 'ba'].includes(written)) {
    expect(right.map((one) => (one ? '✓' : '✗')).join('')).toBe(marks)
  }
})

// Checks how the letters are put together, not whether they are easy to mix up.
it('letters that are alike keep the rest of the letter', () => {
  expect(alikeTo('லை')).toEqual(['ளை', 'ழை'])
  expect(alikeTo('பா')).toEqual(['ப'])
  expect(alikeTo('ல்')).toEqual(['ள்', 'ழ்'])
  expect(alikeTo('x')).toEqual([])
})

it('the harder exercise has four letters that do not belong, and never one that does', () => {
  const word = (tamil: string) => ({ tamil }) as Word
  for (let i = 0; i < 50; i++) {
    const extra = manyExtraLetters(word('பால்'), [word('பால்'), word('abcdef')], true)
    expect(new Set(extra).size).toBe(4)
    expect(extra).not.toContain('பா')
    expect(extra).not.toContain('ல்')
    expect(extra.filter((letter) => /[a-f]/.test(letter)).length).toBeGreaterThanOrEqual(1)
  }
})

it('letters that are alike are not used before they are approved', () => {
  const word = (tamil: string) => ({ tamil }) as Word
  const extra = manyExtraLetters(word('பால்'), [word('பால்'), word('abcdef')], false)
  expect(extra).toHaveLength(4)
  expect(extra.join('')).toMatch(/^[a-f]{4}$/)
})
