import { expect, it } from 'vitest'
import { lettersOf, startOf } from './letters'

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
