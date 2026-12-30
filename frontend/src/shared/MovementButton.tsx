import { useLanguage } from './language'
import styles from './MovementButton.module.css'

interface MovementButtonProps {
  moving: boolean
  onToggle: () => void
}

/** Every page with movement that goes on and on needs this button. */
export function MovementButton({ moving, onToggle }: MovementButtonProps) {
  const { t } = useLanguage()
  return (
    <button
      type="button"
      className={styles.button}
      aria-label={moving ? t.stopMovement : t.startMovement}
      onClick={onToggle}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d={moving ? 'M9 5v14M15 5v14' : 'M8 5v14l11-7Z'} />
      </svg>
    </button>
  )
}
