import { Button } from '../../shared/Button'
import { useLanguage } from '../../shared/language'
import { Stars } from '../../shared/Stars'
import { SavingLater } from '../progress/SavingLater'
import { STARS_TO_UNLOCK } from '../progress/unlock'
import styles from './DoneStep.module.css'
import { StepTitle } from './StepTitle'
import { Guide } from './world/Guide'
import { Scene } from './world/Scene'
import { useWorld } from './world/world'

interface DoneStepProps {
  stars: number
  wordCount: number
  /** Whether the lesson has enough stars, from now or an earlier time, to open the next one. */
  canGoOn: boolean
  onAgain: () => void
  onLeave: () => void
}

export function DoneStep({ stars, wordCount, canGoOn, onAgain, onLeave }: DoneStepProps) {
  const { t } = useLanguage()
  const { friend } = useWorld()
  return (
    <section className={styles.done}>
      <Scene />
      {canGoOn && <Confetti />}
      <div className={styles.panel}>
        <div className={styles.friends}>
          <img src={friend} alt="" />
          <Guide mood="happy" />
        </div>
        <StepTitle text={canGoOn ? t.done : t.doneFewStars} />
        <Stars count={stars} large />
        <p>{canGoOn ? t.doneText(wordCount) : t.needMoreStars(STARS_TO_UNLOCK)}</p>
        <SavingLater />
        <div className={styles.choices}>
          <Button onClick={canGoOn ? onLeave : onAgain}>{canGoOn ? t.goOn : t.playAgain}</Button>
          <Button look="quiet" onClick={canGoOn ? onAgain : onLeave}>
            {canGoOn ? t.playAgain : t.toMap}
          </Button>
        </div>
      </div>
    </section>
  )
}

function Confetti() {
  return (
    <div className={styles.confetti} aria-hidden="true">
      {Array.from({ length: 36 }, (_, i) => (
        <span
          key={i}
          style={{ left: `${(i * 37 + 5) % 100}%`, animationDelay: `${((i * 7) % 10) * 0.09}s` }}
        />
      ))}
    </div>
  )
}
