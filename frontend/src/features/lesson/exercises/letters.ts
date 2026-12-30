import type { Word } from '../../../shared/api'
import { shuffle } from '../lessonSteps'

const EXTRA = 2
const segmenter = new Intl.Segmenter('ta', { granularity: 'grapheme' })

/** Splits into letters as a reader sees them, so that a vowel sign stays with its consonant. */
export function lettersOf(text: string): string[] {
  return Array.from(segmenter.segment(text), ({ segment }) => segment)
}

/** The first letters of a word: as few as possible, but enough to tell it from the others. */
export function startOf(word: string, others: string[]): string {
  const letters = lettersOf(word)
  const different = others.filter((other) => other !== word).map(lettersOf)
  const length = letters.findIndex((_, end) =>
    different.every((other) => letters.slice(0, end + 1).some((letter, i) => letter !== other[i])),
  )
  return length === -1 ? word : letters.slice(0, length + 1).join('')
}

/** Letters from the other words, so that the child has to choose. */
export function extraLetters(word: Word, options: Word[]): string[] {
  const own = lettersOf(word.tamil)
  const others = new Set(options.flatMap((option) => lettersOf(option.tamil)))
  return shuffle([...others].filter((letter) => !own.includes(letter))).slice(0, EXTRA)
}
