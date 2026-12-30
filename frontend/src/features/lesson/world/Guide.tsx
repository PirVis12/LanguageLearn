import { useState, type CSSProperties } from 'react'
import { Elephant, type Trick } from '../../../shared/Elephant'
import { STAR } from '../../../shared/star'
import styles from './Guide.module.css'

const HEART = 'M12 21C-4 10 4 1 12 7c8-6 16 3 0 14Z'
const PIECES = 20

/** How the elephant moves, and what it does with its trunk or ears meanwhile. */
const celebrations = [
  { move: 'somersault', trick: 'flap' },
  // The trick is the whole movement.
  { move: 'hop', trick: 'hop' },
  { move: 'twirl', trick: 'wave' },
  { move: 'rock', trick: 'wave' },
] as const satisfies { move: string; trick: Trick }[]

interface GuideProps {
  /** Happy dances and celebrates, and kind comforts after a mistake. */
  mood?: 'happy' | 'kind'
}

/** The elephant, which reacts to the answers. Only for decoration: the text says the same. */
export function Guide({ mood }: GuideProps) {
  const [celebration] = useState(
    () => celebrations[Math.floor(Math.random() * celebrations.length)] ?? celebrations[0],
  )
  const move = mood === 'happy' ? celebration.move : undefined
  return (
    <div className={styles.guide} data-mood={mood ?? 'calm'} data-move={move}>
      <div>
        <Elephant trick={mood === 'happy' ? celebration.trick : mood && 'wave'} />
      </div>
      {mood === 'kind' && (
        <svg className={styles.comfort} viewBox="0 0 24 24" aria-hidden="true">
          <path d={HEART} />
        </svg>
      )}
      {mood === 'happy' && (
        <div className={styles.party} aria-hidden="true">
          {Array.from({ length: PIECES }, (_, i) => (
            <svg key={i} viewBox="0 0 24 24" style={flight(i)}>
              <path d={i % 2 ? HEART : STAR} />
            </svg>
          ))}
        </div>
      )}
    </div>
  )
}

/** Spreads the pieces in a circle, some further away than others. */
function flight(i: number) {
  const angle = (i / PIECES) * Math.PI * 2
  const distance = 80 + (i % 3) * 45
  return {
    '--x': `${Math.cos(angle) * distance}px`,
    '--y': `${Math.sin(angle) * distance - 30}px`,
    animationDelay: `${(i % 4) * 0.07}s`,
  } as CSSProperties
}
