import type { ReactNode } from 'react'
import { NavLink } from 'react-router'
import { usePlay } from '../features/progress/play'
import { useLanguage } from '../shared/language'
import { tracks, type Track } from '../shared/track'
import styles from './MapSwitch.module.css'

const icons: Record<Track, ReactNode> = {
  read: (
    <path d="M12 7C9 4.5 5.5 4.5 3 5v13c2.5-.5 6-.5 9 2 3-2.5 6.5-2.5 9-2V5c-2.5-.5-6-.5-9 2Zm0 0v13" />
  ),
  write: (
    <path d="M4 20l1.2-5L16 4.2a2 2 0 0 1 3 0l.8.8a2 2 0 0 1 0 3L9 18.8 4 20Zm9.5-13.3 3.8 3.8" />
  ),
}

export function MapSwitch() {
  const { t } = useLanguage()
  const { mapPath } = usePlay()
  return (
    <nav aria-label={t.chooseMap} className={styles.maps}>
      {tracks.map((track) => (
        <NavLink key={track} to={mapPath(track)}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            {icons[track]}
          </svg>
          {t.maps[track].name}
        </NavLink>
      ))}
    </nav>
  )
}
