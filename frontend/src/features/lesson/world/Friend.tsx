import { Drawing } from '../../../shared/Drawing'
import styles from './Friend.module.css'
import { useWorld } from './world'

/** The friend of the theme, who asks the questions. Each one has its own way of being happy. */
export function Friend({ mood }: { mood: 'curious' | 'happy' }) {
  const { name, svg } = useWorld().friend
  return (
    <div className={styles.friend} data-friend={name} data-feeling={mood}>
      <Drawing svg={svg} />
    </div>
  )
}
