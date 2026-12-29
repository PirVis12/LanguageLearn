// Draws the pictures for the Colours theme: the same paint splash in every colour.
// Change something here and run: node scripts/draw-colours.mjs
// A changed picture must be approved again.
import { writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const out = join(dirname(fileURLToPath(import.meta.url)), '../content/pictures')

// The lessons in content/themes/colours.json keep colours apart that look alike with colour
// blindness, such as green and orange, blue and purple, or red and green.
const colours = {
  red: '#e02b2b',
  blue: '#1f6fd6',
  yellow: '#ffd91a',
  orange: '#ff8a1f',
  white: '#ffffff',
  green: '#3fae49',
  pink: '#ff9ecb',
  purple: '#7a3fb0',
  brown: '#6b3f1d',
  black: '#1c1c1c',
}

/** A grey background, so that white stands out and no colour is favoured. */
const BACKGROUND = '#cfd6d4'

const splash = (colour) =>
  `<g fill="${colour}" stroke="#23302b" stroke-width="8" stroke-linejoin="round">` +
  '<path d="M200 62c26 0 30 34 54 40s50-22 70-4-6 44 2 66 44 30 38 56-42 14-58 32 4 58-22 70-38-26-62-24-32 50-60 44-14-46-34-60-58 2-68-22 26-38 26-62-34-42-22-66 44-6 62-20 12-50 74-50z"/>' +
  '<circle cx="68" cy="82" r="22"/><circle cx="346" cy="330" r="26"/><circle cx="62" cy="336" r="15"/></g>' +
  // A shine that shows that the paint is wet, and that black is not a hole.
  '<path d="M150 150q14-28 46-30" fill="none" stroke="#fff" stroke-width="14" stroke-linecap="round" opacity=".55"/>'

function save(name, content) {
  writeFileSync(
    join(out, `${name}.svg`),
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400"><path d="M0 0h400v400H0z" fill="${BACKGROUND}"/>${content}</svg>\n`,
  )
}

for (const [name, colour] of Object.entries(colours)) save(name, splash(colour))

// The picture on the home screen, where the top and bottom are cropped.
const small = Object.values(colours).map((colour, index) => {
  const x = 4 + (index % 4) * 98 + (index >= 8 ? 98 : 0)
  const y = 54 + Math.floor(index / 4) * 98
  return `<g transform="translate(${x} ${y}) scale(.245)">${splash(colour)}</g>`
})
save('colours', small.join(''))
