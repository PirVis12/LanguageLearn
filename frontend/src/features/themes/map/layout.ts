/**
 * Where everything is on the map, in map units. A wide screen gets one wide map that fills it, and
 * a narrow one gets a tall map to scroll through.
 */
export interface Point {
  x: number
  y: number
}

interface RoadPoint extends Point {
  /** How far along the road this is. */
  distance: number
}

export interface MapLayout {
  wide: boolean
  /** Pixels per map unit. */
  scale: number
  width: number
  height: number
  /** The ground below the landmark of each theme, and the sign with its name. */
  places: { landmark: Point; sign: Point }[]
  /** The point on the road below each lesson, for all themes in order. */
  stops: Point[]
  /** How far along the road each lesson is. */
  distances: number[]
  road: RoadPoint[]
  roadPath: string
}

/** The round picture of a lesson, and how far above the road its centre is. */
export const STOP_SIZE = 146
export const STOP_LIFT = 178

/** The height of the header and the start bar, from tokens.css. */
const AROUND_MAP = 176
/** The bar above the page when a teacher sees it as a child, from Preview.module.css. */
export const PREVIEW_BAR = 60
const WIDE_FROM = 800
/** On a lower map, the lessons would be too small to tap. */
const WIDE_MIN_HEIGHT = 360
const WIDE_HEIGHT = 800
/** With less than this, the lessons would touch each other. */
const WIDE_MIN_WIDTH = 1560
const SAMPLES = 40

/**
 * How high a wide map can be on this screen, or null when the screen needs the tall map. A bar above
 * the page does not change which map it is, because the styles of the header follow the screen.
 */
export function wideMapHeight(screenWidth: number, screenHeight: number, bar = 0) {
  const height = screenHeight - AROUND_MAP
  const wide = screenWidth >= WIDE_FROM && height >= WIDE_MIN_HEIGHT && screenWidth > screenHeight
  return wide ? height - bar : null
}

export function createLayout(
  lessonCounts: number[],
  screenWidth: number,
  mapHeight: number | null,
): MapLayout {
  const places: MapLayout['places'] = []
  const stops: Point[] = []
  let scale: number, height: number

  if (mapHeight !== null) {
    scale = Math.min(mapHeight / WIDE_HEIGHT, screenWidth / WIDE_MIN_WIDTH)
    height = WIDE_HEIGHT
    const column = screenWidth / scale / lessonCounts.length
    lessonCounts.forEach((count, theme) => {
      const x = column * (theme + 0.5)
      // Lessons and landmarks change sides, so that the road winds up and down.
      const low = theme % 2 === 0
      const ground = low ? 330 : 700
      places.push({ landmark: { x, y: ground }, sign: { x, y: ground + 48 } })
      for (let i = 0; i < count; i++) {
        stops.push({
          x: x + ((i - (count - 1) / 2) * column) / count,
          y: (low ? 742 : 322) + (i % 2) * (low ? -42 : 42),
        })
      }
    })
  } else {
    scale = Math.min(screenWidth / 400, 1.4)
    const part = screenWidth / scale / 400
    let top = 0
    lessonCounts.forEach((count, theme) => {
      const side = theme % 2 === 0
      const x = (side ? 255 : 145) * part
      places.push({ landmark: { x, y: top + 262 }, sign: { x, y: top + 36 } })
      for (let i = 0; i < count; i++) {
        const left = side === (i % 2 === 0)
        stops.push({ x: (left ? 88 : 312) * part, y: top + 345 + i * 190 })
      }
      top += 145 + count * 190
    })
    height = top + 75
  }

  const wide = mapHeight !== null
  const width = screenWidth / scale
  const ends = wide
    ? [
        { x: -40, y: 700 },
        { x: width + 40, y: 640 },
      ]
    : [
        { x: width / 2, y: -40 },
        { x: width / 2, y: height + 40 },
      ]
  return { wide, scale, width, height, places, stops, ...buildRoad(ends, stops, wide) }
}

function buildRoad([start, end]: Point[], stops: Point[], wide: boolean) {
  const road: RoadPoint[] = []
  const distances: number[] = []
  if (!start || !end) return { road, distances, roadPath: '' }

  let roadPath = `M${start.x} ${start.y}`
  let from = start
  let distance = 0
  road.push({ ...start, distance })
  for (const to of [...stops, end]) {
    const middle = { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 }
    const a = wide ? { x: middle.x, y: from.y } : { x: from.x, y: middle.y }
    const b = wide ? { x: middle.x, y: to.y } : { x: to.x, y: middle.y }
    roadPath += `C${a.x} ${a.y} ${b.x} ${b.y} ${to.x} ${to.y}`
    let last = from
    for (let i = 1; i <= SAMPLES; i++) {
      const point = onCurve([from, a, b, to], i / SAMPLES)
      distance += Math.hypot(point.x - last.x, point.y - last.y)
      road.push({ ...point, distance })
      last = point
    }
    distances.push(distance)
    from = to
  }
  distances.pop()
  return { road, distances, roadPath }
}

function onCurve([a, b, c, d]: [Point, Point, Point, Point], t: number): Point {
  const u = 1 - t
  const mix = (axis: 'x' | 'y') =>
    u ** 3 * a[axis] + 3 * u * u * t * b[axis] + 3 * u * t * t * c[axis] + t ** 3 * d[axis]
  return { x: mix('x'), y: mix('y') }
}

export function pointAt(road: RoadPoint[], distance: number): Point {
  const index = road.findIndex((point) => point.distance >= distance)
  const to = road[index]
  const from = road[index - 1]
  if (!to || !from) return to ?? { x: 0, y: 0 }
  const part = (distance - from.distance) / (to.distance - from.distance || 1)
  return { x: from.x + (to.x - from.x) * part, y: from.y + (to.y - from.y) * part }
}
