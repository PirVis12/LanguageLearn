import { Drawing } from '../../shared/Drawing'
import bird from '../themes/map/art/bird.svg?raw'
import cloud from '../themes/map/art/cloud.svg?raw'
import palmyra from '../themes/map/art/palmyra.svg?raw'
import { landmarkFor } from '../themes/map/landmarks'
import styles from './Sky.module.css'

/** How far down in the sky, how wide, how long it takes to cross, and how much of that has passed. */
const CLOUDS = [
  ['6%', 190, 90, 20],
  ['24%', 130, 70, 50],
  ['38%', 220, 110, 85],
] as const

/** How far from the left and from the bottom of the hills, and how high. A phone shows the last two. */
const PALMS = [
  ['33%', '26%', '46%'],
  ['27%', '8%', '70%'],
  ['68%', '22%', '52%'],
  ['73%', '6%', '74%'],
] as const

/** The sun, the sky and the hills behind the name of the app. Only to look at. */
export function Sky() {
  return (
    <div aria-hidden="true" className={styles.sky}>
      <svg viewBox="0 0 200 200" className={styles.sun}>
        {Array.from({ length: 14 }, (_, i) => (
          <path key={i} d="M100 100L88 0H112Z" transform={`rotate(${(i * 360) / 14} 100 100)`} />
        ))}
        <circle cx="100" cy="100" r="54" />
      </svg>
      {CLOUDS.map(([top, width, duration, passed]) => (
        <div
          key={top}
          className={styles.cloud}
          style={{
            top,
            width,
            animationDuration: `${duration}s`,
            animationDelay: `${-passed}s`,
          }}
        >
          <Drawing svg={cloud} />
        </div>
      ))}
      <div className={styles.bird}>
        <Drawing svg={bird} />
      </div>
      <div className={styles.hills}>
        <svg viewBox="0 0 1600 400" preserveAspectRatio="none">
          <path d="M0 120H1600V400H0Z" className={styles.sea} />
          <path d="M0 170Q300 60 700 160T1600 120V400H0Z" className={styles.far} />
          <path d="M0 250Q420 130 860 230T1600 190V400H0Z" className={styles.middle} />
          <path d="M0 330Q500 220 1000 300T1600 280V400H0Z" className={styles.near} />
        </svg>
        <Drawing svg={landmarkFor('food')} className={styles.market} />
        <Drawing svg={landmarkFor('colours')} className={styles.kovil} />
        {PALMS.map(([left, bottom, height], i) => (
          <div
            key={left}
            className={styles.palm}
            style={{ left, bottom, height, animationDelay: `${-i}s` }}
          >
            <Drawing svg={palmyra} />
          </div>
        ))}
      </div>
    </div>
  )
}
