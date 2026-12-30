import { useLanguage } from '../../shared/language'
import { AnimalPicture } from './AnimalPicture'
import { usePlayers } from './players'
import styles from './PlayerButton.module.css'

/** Shows who plays, and lets another child take over. */
export function PlayerButton() {
  const { t } = useLanguage()
  const { player, choose } = usePlayers()
  if (!player) return null
  return (
    <button
      type="button"
      className={styles.player}
      aria-label={t.players.change(player.nickname)}
      onClick={() => {
        choose(undefined)
      }}
    >
      <AnimalPicture animal={player.animal} />
    </button>
  )
}
