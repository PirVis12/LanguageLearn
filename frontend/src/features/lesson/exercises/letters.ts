import type { Word } from '../../../shared/api'
import { shuffle } from '../lessonSteps'

const EXTRA = 2
const segmenter = new Intl.Segmenter('ta', { granularity: 'grapheme' })

/** Splits into letters as a reader sees them, so that a vowel sign stays with its consonant. */
export function lettersOf(text: string): string[] {
  return Array.from(segmenter.segment(text), ({ segment }) => segment)
}

/** Letters from the other words, so that the child has to choose. */
export function extraLetters(word: Word, options: Word[]): string[] {
  const own = lettersOf(word.tamil)
  const others = new Set(options.flatMap((option) => lettersOf(option.tamil)))
  return shuffle([...others].filter((letter) => !own.includes(letter))).slice(0, EXTRA)
}
