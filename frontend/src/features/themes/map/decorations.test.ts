import { expect, it } from 'vitest'
import { flowersOn } from './decorations'
import { createLayout, STOP_LIFT, STOP_SIZE, wideMapHeight } from './layout'

it.each([
  [1280, 720],
  [1920, 950],
  [360, 740],
  [820, 1180],
])('flowers grow beside the road and the lessons at %d x %d', (width, height) => {
  const layout = createLayout([2, 2, 2, 2, 2], width, wideMapHeight(width, height))
  const flowers = flowersOn(layout)

  expect(flowers.length).toBeGreaterThan(3)
  for (const { x, y } of flowers) {
    for (const point of layout.road)
      expect(Math.hypot(point.x - x, point.y - y)).toBeGreaterThan(40)
    for (const stop of layout.stops) {
      const distance = Math.hypot(stop.x - x, stop.y - STOP_LIFT - y)
      expect(distance).toBeGreaterThan(STOP_SIZE / 2)
    }
  }
})
