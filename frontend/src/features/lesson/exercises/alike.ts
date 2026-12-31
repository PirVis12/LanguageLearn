/**
 * DRAFT, not checked by somebody who knows Tamil. Letters that are easy to mix up, in groups. They
 * are only used as wrong choices, and never shown as a right answer.
 */
const consonants = ['லளழ', 'னணந', 'ரற']
const vowels = ['அஆ', 'இஈ', 'உஊ', 'எஏ', 'ஒஓ']
/** A short vowel sign and its long one. The first pair is a letter without a sign, and with one. */
const signs = [
  ['', 'ா'],
  ['ி', 'ீ'],
  ['ு', 'ூ'],
  ['ெ', 'ே'],
  ['ொ', 'ோ'],
]

/** Letters with another consonant or another vowel length than this one. */
export function alikeTo(letter: string): string[] {
  const [base = '', ...rest] = Array.from(letter)
  const sign = rest.join('')
  const others = (group: string) => Array.from(group).filter((other) => other !== base)

  const sameSign = [...consonants, ...vowels]
    .filter((group) => group.includes(base))
    .flatMap((group) => others(group).map((other) => other + sign))
  // Only consonants have signs.
  const sameBase = /^[\u0B95-\u0BB9]$/.test(base)
    ? signs
        .filter((pair) => pair.includes(sign))
        .flatMap((pair) => pair.filter((other) => other !== sign).map((other) => base + other))
    : []
  return [...sameSign, ...sameBase]
}
