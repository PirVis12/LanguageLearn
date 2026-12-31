import { describe, expect, it } from 'vitest'
import { createLayout, pointAt, STOP_SIZE, wideMapHeight } from './layout'

describe.each([
  ['phone', 360, 740],
  ['phone on its side', 844, 390],
  ['tablet', 820, 1180],
  ['laptop', 1280, 720],
  ['large screen', 1920, 950],
])('on a %s', (_, width, height) => {
  const map = createLayout([2, 2, 2, 2, 2], width, wideMapHeight(width, height))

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

it('a tall map does not depend on the height, which changes when the address bar hides', () => {
  expect(wideMapHeight(360, 740)).toBe(wideMapHeight(360, 680))
})

it('an upright window gets the tall map, because its header has two rows', () => {
  expect(wideMapHeight(900, 1000)).toBeNull()
  expect(wideMapHeight(1000, 900)).toBe(724)
})

it('a bar above the page makes the map lower, but never changes which map it is', () => {
  expect(wideMapHeight(1000, 900, 60)).toBe(664)
  expect(wideMapHeight(900, 890, 60)).toBe(654)
  expect(wideMapHeight(360, 740, 60)).toBeNull()
})
