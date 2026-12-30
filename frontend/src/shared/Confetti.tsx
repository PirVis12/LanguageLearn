import type { CSSProperties } from 'react'
import styles from './Confetti.module.css'

/** Flies out once from the middle of the element around it, after a delay in seconds. */
export function Confetti({ delay = 0 }: { delay?: number }) {
  return (
    <span aria-hidden="true" className={styles.confetti}>
      {Array.from({ length: 16 }, (_, i) => (
        <i
          key={i}
          style={{ '--angle': `${i * 22.5}deg`, animationDelay: `${delay}s` } as CSSProperties}
        />
      ))}
    </span>
  )
}
