// Draws the pictures for the Family theme, so that the family looks the same in all of them.
// Change something here and run: node scripts/draw-family.mjs
// A changed picture must be approved again.
import { writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const out = join(dirname(fileURLToPath(import.meta.url)), '../content/pictures')
const INK = '#23302b'
const SKIN = '#b87a50'
const HAIR = '#2e1f1b'
const GREY = '#d5d3cf'

const line = (d, width, colour = INK) =>
  `<path d="${d}" fill="none" stroke="${colour}" stroke-width="${width}"/>`
const shape = (d, fill) => `<path d="${d}" fill="${fill}"/>`
const circle = (x, y, r, fill, extra = '') =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"${extra}/>`
const star = (x, y, r) => {
  const points = Array.from({ length: 10 }, (_, i) => {
    const angle = (i * Math.PI) / 5 - Math.PI / 2
    const length = i % 2 ? r * 0.45 : r
    return `${(x + Math.cos(angle) * length).toFixed(1)},${(y + Math.sin(angle) * length).toFixed(1)}`
  })
  return `<polygon points="${points.join(' ')}" fill="#fff8e7" stroke-width="3"/>`
}

/** A limb is a thick line in the outline colour with a thinner one in its own colour on top. */
const limb = (d, width, colour) => line(d, width + 9) + line(d, width, colour)

/**
 * One person, drawn around x = 0 with the feet at y = 0. Children have a large head for their
 * height, which makes the age easy to see.
 */
function person({ height, head: r, shoulders, clothes, dress, hair, back = '', front = '', face = '', skin = SKIN }) {
  const y = -height + r
  const neck = y + r * 0.8
  const s = shoulders
  const hip = dress ? -12 : -height * 0.27
  const arm = height * 0.27
  const legs = dress
    ? limb(`M${-s * 0.35} -14V-5M${s * 0.35} -14V-5`, 10, skin)
    : limb(`M${-s * 0.42} ${hip - 4}V-7M${s * 0.42} ${hip - 4}V-7`, s * 0.5, '#3d5a73')
  const width = dress ? s * 1.35 : s * 0.95
  return [
    back,
    legs,
    limb(`M${-s} ${neck + 16}q${-s * 0.5} ${arm * 0.5} ${-s * 0.35} ${arm}M${s} ${neck + 16}q${s * 0.5} ${arm * 0.5} ${s * 0.35} ${arm}`, r * 0.3, skin),
    shape(`M${-s} ${neck + 8}Q0 ${neck - 8} ${s} ${neck + 8}L${width} ${hip}Q0 ${hip + 8} ${-width} ${hip}Z`, clothes),
    front,
    circle(-r * 0.98, y + 3, r * 0.2, skin),
    circle(r * 0.98, y + 3, r * 0.2, skin),
    circle(0, y, r, skin),
    hair(y, r),
    circle(-r * 0.36, y + r * 0.1, r * 0.1, INK, ' stroke="none"'),
    circle(r * 0.36, y + r * 0.1, r * 0.1, INK, ' stroke="none"'),
    line(`M${-r * 0.32} ${y + r * 0.45}q${r * 0.32} ${r * 0.3} ${r * 0.64} 0`, 4),
    typeof face === 'function' ? face(y, r) : face,
  ].join('')
}

const cap = (colour, low = 0.1) => (y, r) =>
  shape(
    `M${-r} ${y + r * low}A${r} ${r} 0 0 1 ${r} ${y + r * low}Q${r * 0.7} ${y - r * 0.6} ${r * 0.1} ${y - r * 0.5}Q${-r * 0.7} ${y - r * 0.5} ${-r} ${y + r * low}Z`,
    colour,
  )
const parting = (colour) => (y, r) =>
  shape(
    `M${-r} ${y + r * 0.2}A${r} ${r} 0 0 1 ${r} ${y + r * 0.2}Q${r * 0.75} ${y - r * 0.35} 0 ${y - r * 0.7}Q${-r * 0.75} ${y - r * 0.35} ${-r} ${y + r * 0.2}Z`,
    colour,
  )
const bunches = (height, r, colour) => {
  const y = -height + r
  return [-1, 1]
    .map((side) => shape(`M${side * r * 0.8} ${y - r * 0.2}q${side * r * 0.95} ${-r * 0.3} ${side * r * 0.75} ${r * 0.75}q${-side * r * 0.1} ${r * 0.6} ${-side * r * 0.4} ${r * 0.4}Z`, HAIR) + circle(side * r * 0.98, y - r * 0.1, r * 0.17, colour))
    .join('')
}
const earrings = (y, r) =>
  circle(-r * 1.02, y + r * 0.36, 5, '#ffb627', ' stroke-width="3"') +
  circle(r * 1.02, y + r * 0.36, 5, '#ffb627', ' stroke-width="3"')
const moustache = (colour) => (y, r) =>
  shape(`M0 ${y + r * 0.3}q${-r * 0.3} ${-r * 0.12} ${-r * 0.5} ${r * 0.14}q${r * 0.3} ${r * 0.14} ${r * 0.5} 0q${r * 0.2} ${r * 0.14} ${r * 0.5} 0q${-r * 0.2} ${-r * 0.26} ${-r * 0.5} ${-r * 0.14}Z`, colour)
const glasses = (y, r) =>
  [-1, 1].map((side) => circle(side * r * 0.38, y + r * 0.1, r * 0.27, 'none', ' stroke-width="4"')).join('') +
  line(`M${-r * 0.11} ${y + r * 0.1}h${r * 0.22}`, 4)
/** The loose end of a sari, from the shoulder and across. */
const sash = (height, r, s, colour) => {
  const neck = -height + r * 1.8
  return shape(`M${s * 0.3} ${neck + 1}L${s} ${neck + 8}Q${s * 0.2} ${neck + 70} ${-s * 1.12} ${neck + 112}L${-s * 1.2} ${neck + 80}Q${-s * 0.1} ${neck + 45} ${s * 0.3} ${neck + 1}Z`, colour)
}

const people = {
  mother: person({
    height: 270, head: 42, shoulders: 40, clothes: '#b93a32', dress: true,
    hair: parting(HAIR), face: earrings, front: sash(270, 42, 40, '#ffb627'),
    back: shape('M20 -262Q62 -240 54 -170Q58 -120 46 -92Q34 -110 34 -160Z', HAIR),
  }),
  father: person({
    height: 290, head: 42, shoulders: 48, clothes: '#14697f',
    hair: cap(HAIR), face: moustache(HAIR),
  }),
  grandmother: person({
    height: 245, head: 42, shoulders: 40, clothes: '#7b5ea7', dress: true,
    hair: parting(GREY), front: sash(245, 42, 40, '#e8d9f2'),
    back: circle(0, -252, 22, GREY),
    face: (y, r) => glasses(y, r) + earrings(y, r),
  }),
  grandfather: person({
    height: 260, head: 42, shoulders: 44, clothes: '#fff8e7',
    // Bald on top, with grey hair at the sides.
    hair: (y, r) => [-1, 1].map((side) => shape(`M${side * r * 0.98} ${y + r * 0.25}q${side * r * 0.3} ${-r * 0.5} ${-side * r * 0.12} ${-r * 0.75}q${-side * r * 0.2} ${r * 0.3} ${side * r * 0.12} ${r * 0.75}Z`, GREY)).join(''),
    face: (y, r) => glasses(y, r) + moustache(GREY)(y, r),
    back: line('M74 0V-104q0 -20 -20 -18', 9),
  }),
  olderBrother: person({
    height: 250, head: 42, shoulders: 38, clothes: '#1f6f50', hair: cap(HAIR, 0),
  }),
  olderSister: person({
    height: 245, head: 42, shoulders: 34, clothes: '#d9577f', dress: true,
    hair: parting(HAIR), back: bunches(245, 42, '#ffb627'),
  }),
  me: person({
    height: 178, head: 40, shoulders: 30, clothes: '#ffb627', hair: cap(HAIR),
    front: star(0, -74, 15),
  }),
  youngerBrother: person({
    height: 148, head: 35, shoulders: 23, clothes: '#1f6f50', hair: cap(HAIR, 0),
  }),
  youngerSister: person({
    height: 148, head: 35, shoulders: 21, clothes: '#d9577f', dress: true,
    hair: parting(HAIR), back: bunches(148, 35, '#ffb627'),
  }),
  // Sits on the floor in a nappy, with a single curl.
  baby: [
    limb('M-24 -14Q-52 -2 -62 -14M24 -14Q52 -2 62 -14', 18, SKIN),
    shape('M-30 -62Q0 -76 30 -62Q40 -24 30 -4Q0 6 -30 -4Q-40 -24 -30 -62Z', SKIN),
    shape('M-34 -28Q0 -18 34 -28Q36 -8 28 -2Q0 6 -28 -2Q-36 -8 -34 -28Z', '#ffffff'),
    limb('M-28 -54Q-48 -44 -54 -58M28 -54Q48 -44 54 -58', 13, SKIN),
    circle(-43, -100, 9, SKIN), circle(43, -100, 9, SKIN),
    circle(0, -104, 44, SKIN),
    line('M-2 -147q-4 -16 8 -16q10 2 4 10', 5),
    circle(-16, -101, 5, INK, ' stroke="none"'), circle(16, -101, 5, INK, ' stroke="none"'),
    circle(-26, -88, 7, '#e88f7d', ' stroke="none"'), circle(26, -88, 7, '#e88f7d', ' stroke="none"'),
    line('M-13 -86q13 13 26 0', 4),
  ].join(''),
}

const at = (name, x, y, scale = 1) =>
  `<g transform="translate(${x} ${y}) scale(${scale})">${people[name]}</g>`
const faded = (content) => `<g opacity=".38">${content}</g>`
const spotlight = (x, y, rx, ry) =>
  `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="#ffe29a" stroke="none"/>`

function save(name, content) {
  writeFileSync(
    join(out, `${name}.svg`),
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400"><path d="M0 0h400v400H0z" fill="#dcefe9"/><path d="M0 330h400v70H0z" fill="#b9dccb"/><g stroke="${INK}" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round">${content}</g></svg>\n`,
  )
}

const FLOOR = 365
save('mother', faded(at('father', 78, FLOOR) + at('me', 330, FLOOR)) + spotlight(205, 215, 92, 172) + at('mother', 205, FLOOR, 1.12))
save('father', faded(at('mother', 78, FLOOR) + at('me', 330, FLOOR)) + spotlight(205, 210, 98, 178) + at('father', 205, FLOOR, 1.1))
save('grandmother', faded(at('grandfather', 78, FLOOR) + at('me', 330, FLOOR)) + spotlight(205, 215, 92, 172) + at('grandmother', 205, FLOOR, 1.18))
save('grandfather', faded(at('grandmother', 78, FLOOR) + at('me', 335, FLOOR)) + spotlight(208, 215, 98, 172) + at('grandfather', 200, FLOOR, 1.18))
// "Me" is always on the left with the star, and is clearly shorter or taller.
save('older-brother', faded(at('me', 105, FLOOR)) + spotlight(262, 208, 100, 178) + at('olderBrother', 262, FLOOR, 1.25))
save('older-sister', faded(at('me', 105, FLOOR)) + spotlight(262, 208, 100, 178) + at('olderSister', 262, FLOOR, 1.25))
save('younger-brother', faded(at('me', 118, FLOOR, 1.75)) + spotlight(292, 278, 88, 110) + at('youngerBrother', 292, FLOOR, 1.15))
save('younger-sister', faded(at('me', 118, FLOOR, 1.75)) + spotlight(292, 278, 92, 110) + at('youngerSister', 292, FLOOR, 1.15))
save('baby', spotlight(200, 215, 170, 165) + at('baby', 200, 345, 1.75))
save('family', at('grandfather', 52, 330, 0.8) + at('father', 134, 330, 0.8) + at('mother', 216, 330, 0.8) + at('grandmother', 346, 330, 0.8) + at('olderSister', 283, 340, 0.68) + at('olderBrother', 90, 365, 0.68) + at('me', 172, 368, 0.72) + at('youngerSister', 250, 368, 0.7) + at('baby', 322, 368, 0.6))
