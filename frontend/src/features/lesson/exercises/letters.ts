import type { Word } from '../../../shared/api'
import { shuffle } from '../lessonSteps'
import { ALIKE_APPROVED, alikeTo } from './alike'

const segmenter = new Intl.Segmenter('ta', { granularity: 'grapheme' })

/** Splits into letters as a reader sees them, so that a vowel sign stays with its consonant. */
export function lettersOf(text: string): string[] {
  return Array.from(segmenter.segment(text), ({ segment }) => segment)
}

/**
 * The first letters of a word: as few as possible, but enough to tell it from the others.
 * Null when that takes the whole word, because then it is the answer.
 */
export function startOf(word: string, others: string[]): string | null {
  const letters = lettersOf(word)
  const different = others.filter((other) => other !== word).map(lettersOf)
  const length = letters.findIndex((_, end) =>
    different.every((other) => letters.slice(0, end + 1).some((letter, i) => letter !== other[i])),
  )
  if (length === -1 || length + 1 === letters.length) return null
  return letters.slice(0, length + 1).join('')
}

const EXTRA = 2
const MANY_EXTRA = 4
/** With more, a long word does not fit on a phone. */
const MOST_LETTERS = 10
/** Not all of them, so that the letters that are not alike also have to be read. */
const MAX_ALIKE = 2

/** Letters that do not belong, so that the child has to choose. They are from the other words. */
export function extraLetters(word: Word, options: Word[], count = EXTRA): string[] {
  const own = lettersOf(word.tamil)
  const others = new Set(options.flatMap((option) => lettersOf(option.tamil)))
  return shuffle([...others].filter((letter) => !own.includes(letter))).slice(0, count)
}

/** More letters, and when they are approved, some that are easy to mix up with those in the word. */
export function manyExtraLetters(
  word: Word,
  options: Word[],
  withAlike = ALIKE_APPROVED,
): string[] {
  const own = lettersOf(word.tamil)
  const similar = withAlike ? own.flatMap(alikeTo) : []
  const alike = shuffle([...new Set(similar)].filter((one) => !own.includes(one)))
  const others = extraLetters(word, options, Infinity)
  const count = Math.max(EXTRA + 1, Math.min(MANY_EXTRA, MOST_LETTERS - own.length))
  return [...new Set([...alike.slice(0, MAX_ALIKE), ...others])].slice(0, count)
}

/**
 * Which of the written letters are right: those that are in the word in the same order. So one
 * letter too many or too few does not make the ones after it wrong.
 */
export function rightLetters(written: string[], word: string[]): boolean[] {
  // The most letters that can be right from a place in each of them to the end.
  const best = Array.from({ length: written.length + 1 }, () =>
    Array.from({ length: word.length + 1 }, () => 0),
  )
  const at = (i: number, j: number) => best[i]?.[j] ?? 0
  for (let i = written.length - 1; i >= 0; i--) {
    for (let j = word.length - 1; j >= 0; j--) {
      const row = best[i]
      if (!row) continue
      row[j] = written[i] === word[j] ? at(i + 1, j + 1) + 1 : Math.max(at(i + 1, j), at(i, j + 1))
    }
  }
  let j = 0
  return written.map((letter, i) => {
    while (j < word.length && letter !== word[j] && at(i, j + 1) === at(i, j)) j++
    const isRight = j < word.length && letter === word[j]
    if (isRight) j++
    return isRight
  })
}
