import type { Theme } from '../../../shared/api'
import { useLanguage } from '../../../shared/language'
import { Elephant } from '../../../shared/Elephant'
import { Stars } from '../../../shared/Stars'
import type { Track } from '../../../shared/track'
import { landmarkFor, plants } from './landmarks'
import { STOP_LIFT, STOP_SIZE, type MapLayout } from './layout'
import styles from './LessonMap.module.css'
import { useWalk } from './useWalk'

export interface Stop {
  id: string
  theme: Theme
  /** The number of the lesson in its theme, from 1. */
  number: number
  pictureUrl: string
  stars: number
  open: boolean
}

interface LessonMapProps {
  track: Track
  layout: MapLayout
  stops: Stop[]
  /** Where the elephant is, or is walking to. */
  selected: string
  onPick: (stop: Stop) => void
}

export function LessonMap({ track, layout, stops, selected, onPick }: LessonMapProps) {
  const { language, t } = useLanguage()
  const { scale } = layout
  const walker = useWalk(
    layout,
    stops.findIndex((stop) => stop.id === selected),
  )
  const themes = [...new Set(stops.map((stop) => stop.theme))]

  return (
    <div className={styles.map} data-track={track} style={{ height: layout.height * scale }}>
      <Ground track={track} layout={layout} themes={themes} />
      <ul className={styles.list}>
        {themes.map((theme, themeIndex) => {
          const sign = layout.places[themeIndex]?.sign
          return (
            <li key={theme.id}>
              <h2 className={styles.sign} style={{ left: at(sign?.x), top: at(sign?.y) }}>
                {theme.name[language]}
              </h2>
              <ul className={styles.list}>
                {stops.map((stop, index) => {
                  if (stop.theme !== theme) return null
                  const point = layout.stops[index]
                  const name = `${theme.name[language]}, ${t.lesson(stop.number)}`
                  return (
                    <li
                      key={stop.id}
                      className={styles.stop}
                      style={{
                        left: at(point?.x),
                        top: at(point && point.y - STOP_LIFT),
                        width: at(STOP_SIZE),
                        height: at(STOP_SIZE),
                      }}
                    >
                      <button
                        type="button"
                        aria-label={stop.open ? name : `${name}, ${t.locked}`}
                        aria-disabled={!stop.open}
                        aria-current={stop.id === selected ? 'step' : undefined}
                        onClick={() => {
                          onPick(stop)
                        }}
                      >
                        <img src={stop.pictureUrl} alt="" />
                      </button>
                      {stop.open ? (
                        <span className={styles.stars}>
                          <Stars count={stop.stars} />
                        </span>
                      ) : (
                        <Lock />
                      )}
                    </li>
                  )
                })}
              </ul>
            </li>
          )
        })}
      </ul>
      <div ref={walker} className={styles.walker} style={{ width: at(128) }}>
        <Elephant />
      </div>
    </div>
  )

  function at(units = 0) {
    return units * scale
  }
}

/** Palms, or what the map has instead, by the road: how far across, and how far down a wide map or a theme on a tall one. */
const WIDE_PALMS = [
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

interface GroundProps {
  track: Track
  layout: MapLayout
  themes: Theme[]
}

function Ground({ track, layout, themes }: GroundProps) {
  const { width, height, wide, places, stops, roadPath } = layout
  const palms = wide
    ? WIDE_PALMS.map(([x, y]) => ({ x: x * width, y: y * height, size: 1 }))
    : places.flatMap(({ landmark }, i) => {
        const side = i % 2 ? 0.92 : 0.08
        const next = i % 2 ? 0.82 : 0.18
        return [
          { x: side * width, y: landmark.y + 215, size: 0.8 },
          { x: next * width, y: landmark.y + 225, size: 0.62 },
        ]
      })
  return (
    <svg viewBox={`0 0 ${width} ${height}`} aria-hidden="true" className={styles.ground}>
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
      {wide && (
        <path
          d={`M-20-20H${width + 20}V70Q${width * 0.9} 40 ${width * 0.8} 58T${width * 0.6} 44 ${width * 0.4} 56 ${width * 0.2} 42-20 58Z`}
          className={styles.sea}
        />
      )}
      <path d={roadPath} className={styles.roadEdge} />
      <path d={roadPath} className={styles.road} />
      <path d={roadPath} className={styles.roadLine} />
      {palms.map(({ x, y, size }) => (
        <image
          key={`${x} ${y}`}
          href={plants[track]}
          x={x - 50 * size}
          y={y - 170 * size}
          width={100 * size}
          height={180 * size}
        />
      ))}
      {themes.map((theme, i) => {
        const { x, y } = places[i]?.landmark ?? { x: 0, y: 0 }
        const size = wide ? 1.02 : 0.82
        return (
          <image
            key={theme.id}
            href={landmarkFor(theme.id)}
            x={x - 170 * size}
            y={y - 270 * size}
            width={340 * size}
            height={320 * size}
          />
        )
      })}
      {stops.map(({ x, y }) => (
        <g key={`${x} ${y}`}>
          <path d={`M${x} ${y - 6}V${y - 110}`} className={styles.postEdge} />
          <path d={`M${x} ${y - 6}V${y - 110}`} className={styles.post} />
        </g>
      ))}
    </svg>
  )
}

function Lock() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={styles.lock}>
      <path d="M7 11V8a5 5 0 0 1 10 0v3" fill="none" strokeWidth="2.5" />
      <rect x="4" y="10.5" width="16" height="11" rx="3" strokeWidth="2" />
      <circle cx="12" cy="16" r="1" />
    </svg>
  )
}
