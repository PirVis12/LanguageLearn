import { useState, type CSSProperties } from 'react'
import { Drawing } from '../../../shared/Drawing'
import { useLanguage } from '../../../shared/language'
import { landmarkFor } from './landmarks'
import styles from './Place.module.css'

interface PlaceProps {
  themeId: string
  name: string
  style: CSSProperties
}

/** The place of a theme. Something happens there when it is pressed, only for fun. */
export function Place({ themeId, name, style }: PlaceProps) {
  const { t } = useLanguage()
  const [playing, setPlaying] = useState(false)
  return (
    <button
      type="button"
      aria-label={t.whatHappens(name)}
      data-playing={playing}
      className={styles.place}
      style={style}
      onClick={() => {
        setPlaying(true)
      }}
      onAnimationEnd={(event) => {
        // The parts inside have shorter animations, which also end up here.
        if (event.target === event.currentTarget) setPlaying(false)
      }}
    >
      <Drawing svg={landmarkFor(themeId)} />
    </button>
  )
}
