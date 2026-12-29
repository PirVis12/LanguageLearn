import { Button } from '../../shared/Button'
import { useLanguage } from '../../shared/language'
import { Stars } from '../../shared/Stars'
import { StepLayout } from './StepLayout'

interface DoneStepProps {
  stars: number
  wordCount: number
  onAgain: () => void
  onLeave: () => void
}

export function DoneStep({ stars, wordCount, onAgain, onLeave }: DoneStepProps) {
  const { t } = useLanguage()
  return (
    <StepLayout
      title={t.done}
      footer={
        <>
          <Button onClick={onLeave}>{t.backToThemes}</Button>
          <Button look="quiet" onClick={onAgain}>
            {t.playAgain}
          </Button>
        </>
      }
    >
      <img src="/elephant.svg" alt="" width="220" height="198" />
      <Stars count={stars} large />
      <p>{t.doneText(wordCount)}</p>
    </StepLayout>
  )
}
