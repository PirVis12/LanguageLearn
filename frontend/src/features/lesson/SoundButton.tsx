import { useLanguage } from '../../shared/language'
import styles from './SoundButton.module.css'
import { SpeakerIcon } from './SpeakerIcon'
import { useSound } from './useSound'

export function SoundButton({ url }: { url: string | null }) {
  const { t } = useLanguage()
  const { play, failed } = useSound()

  if (url === null) return <p className={styles.note}>{t.noSound}</p>
  return (
    <>
      <button
        type="button"
        className={styles.sound}
        aria-label={t.listen}
        onClick={() => void play(url)}
      >
        <SpeakerIcon />
      </button>
      {failed && <p role="alert">{t.soundFailed}</p>}
    </>
  )
}
