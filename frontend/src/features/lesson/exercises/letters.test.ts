import { expect, it } from 'vitest'
import { lettersOf } from './letters'

// Checks how the script is divided, not whether the words are right.
it.each([
  ['பால்', ['பா', 'ல்']],
  ['சோறு', ['சோ', 'று']],
  ['தண்ணி', ['த', 'ண்', 'ணி']],
])('%s is divided into letters', (word, letters) => {
  expect(lettersOf(word)).toEqual(letters)
})
