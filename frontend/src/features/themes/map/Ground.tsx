import type { CSSProperties, Ref } from 'react'
import { Drawing } from '../../../shared/Drawing'
import type { Track } from '../../../shared/track'
import cloud from './art/cloud.svg?raw'
import sailingBoat from './art/sailing-boat.svg?raw'
import { flowersOn, plantsOn } from './decorations'
import styles from './Ground.module.css'
import { looks } from './landmarks'
import type { MapLayout } from './layout'

/** How far down the map, how wide, how long it takes to cross, and how much of that has passed. */
const CLOUDS = [
  [0.16, 190, 74, 8],
  [0.42, 150, 96, 60],
  [0.7, 210, 86, 40],
] as const

interface GroundProps {
  track: Track
  layout: MapLayout
  /** The part of the road where the elephant has been. */
  walked: Ref<SVGPathElement>
}

/** Everything on the map that is only to look at. It lies below what can be pressed. */
export function Ground({ track, layout, walked }: GroundProps) {
  const { width, height, wide, stops, roadPath, scale } = layout
  const look = looks[track]
  const viewBox = `0 0 ${width} ${height}`

  /** The place and size of a drawing, and when it moves, so that they do not all move together. */
  function box(x: number, y: number, w: number, h: number, delay: number): CSSProperties {
    return {
      left: x * scale,
      top: y * scale,
      width: w * scale,
      height: h * scale,
      animationDelay: `${-delay}s`,
    }
  }

  return (
    <div aria-hidden="true" className={styles.ground}>
      <svg viewBox={viewBox}>
        {Array.from({ length: Math.ceil(height / 90) }, (_, i) => (
          <ellipse
            key={i}
            cx={(i * 397) % width}
            cy={(i * 211 + 90) % height}
            rx="150"
            ry="52"
            className={styles.shade}
          />
        ))}
      </svg>
      {wide && (
        <div className={styles.sea} style={{ height: 92 * scale }}>
          <Wave className={styles.sand} height={66} />
          <Wave className={styles.foam} height={55} />
          <Wave className={styles.water} height={47} />
          <div className={styles.boat} style={box(0, 2, 48, 45, 17)}>
            <Drawing svg={sailingBoat} />
          </div>
        </div>
      )}
      {flowersOn(layout).map(({ x, y }, i) => (
        <div
          key={`${x} ${y}`}
          className={styles.plant}
          style={box(x - 13, y - 26, 26, 28, i * 0.7)}
        >
          <Drawing svg={look.flowers[(i % 3) as 0 | 1 | 2]} />
        </div>
      ))}
      <svg viewBox={viewBox} className={styles.roads}>
        <path d={roadPath} className={styles.roadShadow} />
        <path d={roadPath} className={styles.roadEdge} />
        <path d={roadPath} className={styles.road} />
        <path ref={walked} d={roadPath} strokeDasharray="0 99999" className={styles.walked} />
        <path d={roadPath} className={styles.roadLine} />
        {stops.map(({ x, y }) => (
          <g key={`${x} ${y}`}>
            <ellipse cx={x} cy={y - 2} rx="22" ry="7" className={styles.postShadow} />
            <path d={`M${x} ${y - 6}V${y - 110}`} className={styles.postEdge} />
            <path d={`M${x} ${y - 6}V${y - 110}`} className={styles.post} />
          </g>
        ))}
      </svg>
      {CLOUDS.map(([down, size, duration, passed]) => (
        <div
          key={down}
          className={styles.cloud}
          style={{
            ...box(0, down * height, size, size * 0.625, passed),
            animationDuration: `${duration}s`,
          }}
        >
          <Drawing svg={cloud} />
        </div>
      ))}
      {plantsOn(layout).map(({ x, y, size }, i) => (
        <div
          key={`${x} ${y}`}
          className={styles.plant}
          style={box(x - 50 * size, y - 170 * size, 100 * size, 180 * size, i * 0.8)}
        >
          <Drawing svg={look.plant} />
        </div>
      ))}
      <div className={styles.flyer} style={box(0, height * (wide ? 0.3 : 0.24), 54, 34, 9)}>
        <Drawing svg={look.flyer} />
      </div>
    </div>
  )
}

/** Twice as wide as the map and the same all the way, so that it can move without an end. */
function Wave({ className, height }: { className: string | undefined; height: number }) {
  const waves = Array.from({ length: 20 }, (_, i) => `q40 ${i % 2 ? -14 : 14} 80 0`).join('')
  return (
    <svg viewBox="0 0 1600 92" preserveAspectRatio="none" className={className}>
      <path d={`M0 0V${height}${waves}V0Z`} />
    </svg>
  )
}
