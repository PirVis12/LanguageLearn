// Draws the pictures for the Body theme. Small parts are close-ups, and for the others the rest of
// the child is faded. Change something here and run: node scripts/draw-body.mjs
// A changed picture must be approved again.
import { circle, faded, HAIR, INK, limb, line, saveScene as save, shape, SKIN, spotlight } from './drawing.mjs'

const SHIRT = '#ffb627'
const SHORTS = '#3d5a73'
const dot = (x, y, r, fill = INK) => circle(x, y, r, fill, ' stroke="none"')

/** A face around x, y with radius r. Leave out a part by setting it to false. */
function face(x, y, r, { ears = true, hair = true, nose = true } = {}) {
  return [
    ears && circle(x - r, y + r * 0.08, r * 0.2, SKIN) + circle(x + r, y + r * 0.08, r * 0.2, SKIN),
    circle(x, y, r, SKIN),
    hair &&
      shape(
        `M${x - r} ${y - r * 0.02}A${r} ${r} 0 0 1 ${x + r} ${y - r * 0.02}Q${x + r * 0.7} ${y - r * 0.62} ${x + r * 0.1} ${y - r * 0.52}Q${x - r * 0.7} ${y - r * 0.52} ${x - r} ${y - r * 0.02}Z`,
        HAIR,
      ),
    dot(x - r * 0.36, y + r * 0.05, r * 0.1),
    dot(x + r * 0.36, y + r * 0.05, r * 0.1),
    nose && line(`M${x - r * 0.08} ${y + r * 0.26}q${r * 0.08} ${r * 0.08} ${r * 0.16} 0`, 5),
    line(`M${x - r * 0.32} ${y + r * 0.5}q${r * 0.32} ${r * 0.28} ${r * 0.64} 0`, 5),
  ]
    .filter(Boolean)
    .join('')
}

/** Skin around a close-up, so that it is seen as part of a face. */
const skin = circle(200, 200, 178, SKIN)

save(
  'head',
  faded(limb('M112 330Q70 370 60 420M288 330Q330 370 340 420', 40, SKIN) + shape('M108 318Q200 270 292 318L300 420H100Z', SHIRT)) +
    spotlight(200, 170, 172, 160) +
    face(200, 172, 122),
)

save(
  'eye',
  skin +
    line('M78 112Q200 38 322 112', 26, HAIR) +
    line('M92 172L66 146M138 138L122 108M200 126V92M262 138L278 108M308 172L334 146', 9) +
    shape('M52 212Q200 62 348 212Q200 344 52 212Z', '#ffffff') +
    circle(200, 208, 62, '#7a4a26') +
    dot(200, 208, 31) +
    dot(222, 186, 13, '#ffffff'),
)

save(
  'ear',
  faded(face(70, 205, 175, { ears: false })) +
    spotlight(290, 205, 100, 140) +
    shape('M240 170Q246 98 304 98Q366 104 360 180Q354 226 322 250Q312 306 270 300Q240 290 242 240Z', SKIN) +
    line('M270 172Q280 130 312 134Q336 146 322 182Q296 208 300 240', 7),
)

save(
  'nose',
  faded(face(200, 200, 176, { nose: false })) +
    spotlight(200, 222, 78, 92) +
    shape('M180 158Q176 212 150 232Q138 270 174 268Q200 284 226 268Q262 270 250 232Q224 212 220 158', SKIN) +
    dot(178, 252, 9) +
    dot(222, 252, 9),
)

save(
  'mouth',
  skin +
    shape('M66 172Q136 128 200 160Q264 128 334 172Q310 312 200 312Q90 312 66 172Z', '#c9504c') +
    shape('M102 188Q200 206 298 188Q276 278 200 278Q124 278 102 188Z', '#5b1f24') +
    shape('M140 256Q200 206 260 256Q236 278 200 278Q164 278 140 256Z', '#ef9a8c'),
)

const fingers = [
  ['M150 232L116 124', 38],
  ['M180 222L170 84', 38],
  ['M220 222L232 86', 38],
  ['M250 234L288 128', 38],
  ['M146 292L66 236', 40],
  ['M200 300V430', 92],
  ['M176 266H224M184 292H216', 108],
]
save(
  'hand',
  spotlight(190, 205, 172, 172) +
    fingers.map(([d, width]) => line(d, width + 10)).join('') +
    fingers.map(([d, width]) => line(d, width, SKIN)).join('') +
    line('M146 262Q190 232 246 250M160 300Q172 262 214 262', 5),
)

const curls = '#8d9a95'
save(
  'hair',
  spotlight(200, 200, 182, 182) +
    shape('M84 190Q66 42 200 40Q334 42 316 190Q352 250 318 300Q344 344 292 362Q200 330 108 362Q56 344 82 300Q48 250 84 190Z', HAIR) +
    // The face is pale instead of transparent, so that the hair behind does not show through.
    `<g stroke="${curls}">${circle(200, 212, 88, '#e6d3c5')}</g>` +
    dot(170, 218, 8, curls) +
    dot(230, 218, 8, curls) +
    line('M174 250q26 22 52 0', 5, curls) +
    shape('M108 218Q100 108 200 104Q300 108 292 218Q276 158 214 146Q150 158 108 218Z', HAIR) +
    line('M104 226Q92 270 110 320M296 226Q308 270 290 320M150 84Q176 64 210 66', 6, '#6d5148'),
)

save(
  'tooth',
  spotlight(200, 205, 165, 172) +
    shape('M112 112Q150 66 200 98Q250 66 288 112Q314 166 288 222Q274 256 268 312Q258 348 236 332Q222 312 218 268Q200 242 182 268Q178 312 164 332Q142 348 132 312Q126 256 112 222Q86 166 112 112Z', '#ffffff') +
    line('M134 142Q142 120 162 114', 12, '#cfe3ea'),
)

const leg = (x, side) =>
  limb(`M${x} 170V338L${x + side * 26} 346`, 50, SKIN) + line(`M${x - 12} 246q12 10 24 0`, 5)
save(
  'leg',
  spotlight(200, 255, 150, 140) +
    leg(156, -1) +
    leg(244, 1) +
    faded(limb('M104 20Q70 70 84 122M296 20Q330 70 316 122', 34, SKIN)) +
    faded(shape('M112 -10H288V112H112Z', SHIRT)) +
    // Pale and not transparent, so that the legs end where the shorts begin.
    `<g stroke="#96a39f">${shape('M112 108H288L294 200H212L200 168L188 200H106Z', '#a9bcc4')}</g>`,
)

save(
  'stomach',
  faded(
    limb('M108 150Q44 190 62 262M292 150Q356 190 338 262', 38, SKIN) +
      shape('M104 290H296L304 420H212L200 372L188 420H96Z', SHORTS) +
      face(200, 48, 78),
  ) +
    spotlight(200, 218, 128, 118) +
    shape('M116 142Q200 118 284 142Q318 222 290 296Q200 328 110 296Q82 222 116 142Z', SKIN) +
    line('M192 236q8 12 16 0', 7),
)

// The picture on the home screen, where the top and bottom are cropped.
save(
  'body',
  limb('M160 196Q104 186 78 134M240 196Q296 186 322 134', 24, SKIN) +
    limb('M176 262V334L160 338M224 262V334L240 338', 30, SKIN) +
    shape('M154 236H246L252 290H206L200 274L194 290H148Z', SHORTS) +
    shape('M152 180Q200 160 248 180L250 248Q200 256 150 248Z', SHIRT) +
    face(200, 120, 58),
)
