// Shared by the scripts that draw pictures for the themes.
import { writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const out = join(dirname(fileURLToPath(import.meta.url)), '../content/pictures')

export const INK = '#23302b'
export const SKIN = '#b87a50'
export const HAIR = '#2e1f1b'

export const line = (d, width, colour = INK) =>
  `<path d="${d}" fill="none" stroke="${colour}" stroke-width="${width}"/>`
export const shape = (d, fill) => `<path d="${d}" fill="${fill}"/>`
export const circle = (x, y, r, fill, extra = '') =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"${extra}/>`
/** A limb is a thick line in the outline colour with a thinner one in its own colour on top. */
export const limb = (d, width, colour) => line(d, width + 9) + line(d, width, colour)
export const faded = (content) => `<g opacity=".38">${content}</g>`
export const spotlight = (x, y, rx, ry) =>
  `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="#ffe29a" stroke="none"/>`

export function save(name, content) {
  writeFileSync(
    join(out, `${name}.svg`),
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400">${content}</svg>\n`,
  )
}

/** Saves a picture of people, with their room and the style of their outlines. */
export function saveScene(name, content) {
  save(
    name,
    `<path d="M0 0h400v400H0z" fill="#dcefe9"/><path d="M0 330h400v70H0z" fill="#b9dccb"/><g stroke="${INK}" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round">${content}</g>`,
  )
}
