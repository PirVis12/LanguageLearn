import { describe, expect, it } from 'vitest'
import { createLayout, pointAt, STOP_SIZE } from './layout'

describe.each([
  ['phone', 360, 560],
  ['tablet', 820, 1000],
  ['laptop', 1280, 544],
  ['large screen', 1920, 774],
])('on a %s', (_, width, height) => {
  const map = createLayout([2, 2, 2, 2, 2], width, height)

  it('every stop is inside the map', () => {
    for (const { x } of map.stops) {
      expect(x).toBeGreaterThan(STOP_SIZE / 2)
      expect(x).toBeLessThan(map.width - STOP_SIZE / 2)
    }
    expect(map.width * map.scale).toBeCloseTo(width)
  })

  it('no stops overlap, and all are large enough to tap', () => {
    map.stops.forEach((a, i) => {
      for (const b of map.stops.slice(i + 1)) {
        expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(STOP_SIZE)
      }
    })
    expect(STOP_SIZE * map.scale).toBeGreaterThan(56)
  })

  it('the road leads to every stop in order', () => {
    map.stops.forEach((stop, i) => {
      const point = pointAt(map.road, map.distances[i] ?? NaN)
      expect(Math.hypot(point.x - stop.x, point.y - stop.y)).toBeLessThan(1)
    })
    expect([...map.distances].sort((a, b) => a - b)).toEqual(map.distances)
  })
})
