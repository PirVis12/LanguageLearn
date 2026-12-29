/**
 * Writes a content folder for the browser tests. The words are made up on purpose. Three are
 * approved, and "secret" has everything except an approval, so it must never be shown.
 */
import { createHash } from 'node:crypto'
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const dir = process.argv[2]
if (!dir) throw new Error('Usage: node createContent.ts <folder>')
for (const folder of ['themes', 'pictures', 'audio']) mkdirSync(join(dir, folder))

/** A short silent MP3: ten MPEG-1 Layer III frames of 128 kbit/s, 44.1 kHz. */
const frame = Buffer.alloc(417)
frame.set([0xff, 0xfb, 0x90, 0x64])
const audio = Buffer.concat(Array.from({ length: 10 }, () => frame))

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

const colours = { sun: '#ffb627', leaf: '#1f6f50', wave: '#14697f', secret: '#b93a32' }
const approvals: Record<string, { date: string; fingerprint: string }> = {}
const words = Object.entries(colours).map(([id, colour]) => {
  const picture = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 9 9"><path fill="${colour}" d="M0 0h9v9H0z"/></svg>`
  const word = {
    id,
    tamil: `ta-${id}`,
    latin: `latin-${id}`,
    meaning: { nb: `nb-${id}`, en: `en-${id}` },
    picture: { file: `${id}.svg`, source: 'test', author: 'test', licence: 'CC0' },
  }
  writeFileSync(join(dir, 'pictures', `${id}.svg`), picture)
  writeFileSync(join(dir, 'audio', `${id}.mp3`), audio)
  if (id !== 'secret') {
    approvals[id] = {
      date: '2026-01-01',
      fingerprint: fingerprint([
        word.tamil,
        word.latin,
        word.meaning.nb,
        word.meaning.en,
        picture,
        audio,
      ]),
    }
  }
  return word
})
const theme = {
  id: 'test',
  position: 1,
  name: { nb: 'Prøve', en: 'Test' },
  picture: 'sun.svg',
  lessons: [{ id: 'test-1', words }],
}
writeFileSync(join(dir, 'themes', 'test.json'), JSON.stringify(theme))
writeFileSync(join(dir, 'approvals.json'), JSON.stringify(approvals))
