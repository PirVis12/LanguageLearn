import { useEffect, useRef, type CSSProperties } from 'react'
import type { Theme } from '../../../shared/api'
import { useLanguage } from '../../../shared/language'
import { Elephant } from '../../../shared/Elephant'
import { Stars } from '../../../shared/Stars'
import type { Track } from '../../../shared/track'
import { Ground } from './Ground'
import { STOP_LIFT, STOP_SIZE, type MapLayout } from './layout'
import styles from './LessonMap.module.css'
import { Place } from './Place'
import { useTricks } from './useTricks'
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
  /** A lesson that has just opened. The padlock opens while the child watches. */
  opening: string | undefined
  /** The locked lesson that was pressed last. */
  refused: string | undefined
  /** Whether things may move all the time. */
  moving: boolean
  onPick: (stop: Stop) => void
}

export function LessonMap({
  track,
  layout,
  stops,
  selected,
  opening,
  refused,
  moving,
  onPick,
}: LessonMapProps) {
  const { language, t } = useLanguage()
  const { scale } = layout
  const { walker, walked } = useWalk(
    layout,
    stops.findIndex((stop) => stop.id === selected),
  )
  const trick = useTricks(moving)
  const opened = useRef<HTMLLIElement>(null)
  const shown = useRef<string>(undefined)

  // On a tall map, the lesson that opens can be below the screen. Only once, because the page
  // follows the elephant after that.
  useEffect(() => {
    if (shown.current === opening) return
    shown.current = opening
    if (layout.wide || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    opened.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }, [layout, opening])

  const openingIndex = stops.findIndex((stop) => stop.id === opening)
  const themes = [...new Set(stops.map((stop) => stop.theme))]

  return (
    <div
      className={styles.map}
      data-track={track}
      data-moving={moving}
      style={{ height: layout.height * scale }}
    >
      <Ground track={track} layout={layout} walked={walked} />
      <ul className={styles.list}>
        {themes.map((theme, themeIndex) => {
          const { sign, landmark } = layout.places[themeIndex] ?? {}
          const size = layout.wide ? 1.02 : 0.82
          return (
            <li key={theme.id}>
              <h2 className={styles.sign} style={{ left: at(sign?.x), top: at(sign?.y) }}>
                {theme.name[language]}
              </h2>
              <Place
                themeId={theme.id}
                name={theme.name[language]}
                style={{
                  left: at(landmark && landmark.x - 170 * size),
                  top: at(landmark && landmark.y - 270 * size),
                  width: at(340 * size),
                  height: at(320 * size),
                }}
              />
              <ul className={styles.list}>
                {stops.map((stop, index) => {
                  if (stop.theme !== theme) return null
                  const point = layout.stops[index]
                  const name = `${theme.name[language]}, ${t.lesson(stop.number)}`
                  return (
                    <li
                      key={stop.id}
                      ref={stop.id === opening ? opened : undefined}
                      className={styles.stop}
                      data-opening={stop.id === opening || undefined}
                      data-refused={stop.id === refused || undefined}
                      data-finished={index === openingIndex - 1 || undefined}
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
                      {stop.id === opening && (
                        <>
                          <Lock />
                          <Confetti />
                        </>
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
        <Elephant trick={trick} />
      </div>
    </div>
  )

  function at(units = 0) {
    return units * scale
  }
}

function Lock() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={styles.lock}>
      <path
        d="M7 12.5V8a5 5 0 0 1 10 0v5.5"
        fill="none"
        strokeWidth="2.5"
        className={styles.shackle}
      />
      <rect x="4" y="10.5" width="16" height="11" rx="3" strokeWidth="2" />
      <circle cx="12" cy="16" r="1" />
    </svg>
  )
}

function Confetti() {
  return (
    <span aria-hidden="true" className={styles.confetti}>
      {Array.from({ length: 16 }, (_, i) => (
        <i key={i} style={{ '--angle': `${i * 22.5}deg` } as CSSProperties} />
      ))}
    </span>
  )
}
