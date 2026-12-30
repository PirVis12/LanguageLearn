import { focusOnMount } from '../../shared/focusOnMount'
import { useLanguage } from '../../shared/language'
import { AnimalPicture } from './AnimalPicture'
import { usePlayers } from './players'
import styles from './WhoPlays.module.css'

/** The child finds their own animal. No password, and no reading needed. */
export function WhoPlays() {
  const { t } = useLanguage()
  const { list, choose } = usePlayers()
  return (
    <div className={styles.who}>
      <h1 ref={focusOnMount} tabIndex={-1}>
        {t.players.who}
      </h1>
      <ul>
        {list.map((child) => (
          <li key={child.id}>
            <button
              type="button"
              onClick={() => {
                choose(child)
              }}
            >
              <AnimalPicture animal={child.animal} />
              {child.nickname}
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}
