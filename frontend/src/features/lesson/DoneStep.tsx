import { Button } from '../../shared/Button'
import { useLanguage } from '../../shared/language'
import { Stars } from '../../shared/Stars'
import { STARS_TO_UNLOCK } from '../progress/unlock'
import { StepLayout } from './StepLayout'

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
  return (
    <StepLayout
      title={canGoOn ? t.done : t.doneFewStars}
      footer={
        canGoOn ? (
          <>
            <Button onClick={onLeave}>{t.goOn}</Button>
            <Button look="quiet" onClick={onAgain}>
              {t.playAgain}
            </Button>
          </>
        ) : (
          <>
            <Button onClick={onAgain}>{t.playAgain}</Button>
            <Button look="quiet" onClick={onLeave}>
              {t.toMap}
            </Button>
          </>
        )
      }
    >
      <img src="/elephant.svg" alt="" width="220" height="198" />
      <Stars count={stars} large />
      <p>{canGoOn ? t.doneText(wordCount) : t.needMoreStars(STARS_TO_UNLOCK)}</p>
    </StepLayout>
  )
}
