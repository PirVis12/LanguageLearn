import { STOP_LIFT, STOP_SIZE, type MapLayout, type Point } from './layout'

/** How far across, and how far down a wide map. */
const WIDE_PLANTS = [
  [0.012, 0.56],
  [0.2, 0.3],
  [0.215, 0.2],
  [0.185, 0.98],
  [0.405, 0.99],
  [0.42, 0.28],
  [0.59, 0.3],
  [0.605, 0.97],
  [0.79, 0.99],
  [0.8, 0.28],
  [0.815, 0.7],
  [0.985, 0.6],
] as const

/** Palms, or what the map has instead, by the road. The point is where they touch the ground. */
export function plantsOn({ wide, width, height, places }: MapLayout) {
  if (wide) return WIDE_PLANTS.map(([x, y]) => ({ x: x * width, y: y * height, size: 1 }))
  return places.flatMap(({ landmark }, i) => {
    const side = i % 2 ? 0.92 : 0.08
    const next = i % 2 ? 0.82 : 0.18
    return [
      { x: side * width, y: landmark.y + 215, size: 0.8 },
      { x: next * width, y: landmark.y + 225, size: 0.62 },
    ]
  })
}

/** Small flowers on the ground, where nothing else is. */
export function flowersOn({ wide, width, height, places, stops, road }: MapLayout): Point[] {
  const count = Math.ceil((width * height) / 11000)
  const top = wide ? 110 : 20
  // Looks random, but is the same every time.
  const spread = Array.from({ length: count }, (_, i) => ({
    x: (i * 283 + 60) % width,
    y: top + ((i * 379 + 130) % (height - top - 20)),
  }))
  return spread.filter(
    ({ x, y }) =>
      road.every((point) => Math.hypot(point.x - x, point.y - y) > 52) &&
      places.every(
        ({ landmark }) =>
          Math.abs(landmark.x - x) > 170 || y < landmark.y - 250 || y > landmark.y + 75,
      ) &&
      stops.every(
        (stop) => Math.abs(stop.x - x) > 95 || y < stop.y - STOP_LIFT - STOP_SIZE || y > stop.y,
      ),
  )
}
