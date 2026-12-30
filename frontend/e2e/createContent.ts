/**
 * Writes a content folder for the browser tests. The words are made up on purpose. There
 * are two lessons, and "secret" has everything except an approval, so it must never be shown.
 */
import { createHash } from 'node:crypto'
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const dir = process.argv[2]
if (!dir) throw new Error('Usage: node createContent.ts <folder>')
for (const folder of ['themes', 'pictures']) mkdirSync(join(dir, folder))

function fingerprint(parts: (string | Buffer)[]) {
  const hash = createHash('sha256')
  for (const part of parts) {
    const bytes = Buffer.from(part)
    const length = Buffer.alloc(4)
    length.writeInt32BE(bytes.length)
    hash.update(length).update(bytes)
  }
  return hash.digest('hex')
}

const colours = {
  sun: '#ffb627',
  leaf: '#1f6f50',
  wave: '#14697f',
  secret: '#b93a32',
  moon: '#cfd6d4',
  rock: '#5a6660',
  rain: '#6fc3dc',
}
const approvals: Record<string, { date: string; fingerprint: string }> = {}
const words = Object.entries(colours).map(([id, colour]) => {
  const picture = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 9 9"><path fill="${colour}" d="M0 0h9v9H0z"/></svg>`
  const word = {
    id,
    tamil: `ta-${id}`,
    latin: `latin-${id}`,
    meaning: { nb: `nb-${id}`, en: `en-${id}` },
    // Only the hint of "sun" is approved, so the others must never be shown.
    hint: { tamil: `clue-${id}`, latin: `latin-clue-${id}` },
    picture: {
      file: `${id}.svg`,
      source: `https://example.org/${id}`,
      author: `author-${id}`,
      licence: id === 'sun' ? 'CC BY 4.0' : 'CC0',
      cropped: id === 'sun',
    },
  }
  writeFileSync(join(dir, 'pictures', `${id}.svg`), picture)
  const date = '2026-01-01'
  const wordFingerprint = fingerprint([
    word.tamil,
    word.latin,
    word.meaning.nb,
    word.meaning.en,
    picture,
  ])
  if (id !== 'secret') approvals[id] = { date, fingerprint: wordFingerprint }
  if (id === 'sun') {
    approvals[`${id}/hint`] = {
      date,
      fingerprint: fingerprint([wordFingerprint, word.hint.tamil, word.hint.latin]),
    }
  }
  return word
})
const theme = {
  id: 'test',
  position: 1,
  name: { nb: 'Prøve', en: 'Test' },
  picture: 'sun.svg',
  lessons: [
    { id: 'test-1', words: words.slice(0, 4) },
    { id: 'test-2', words: words.slice(4) },
  ],
}
writeFileSync(join(dir, 'themes', 'test.json'), JSON.stringify(theme))
writeFileSync(join(dir, 'approvals.json'), JSON.stringify(approvals))
