import type { Word } from '../../shared/api'
import { Button } from '../../shared/Button'
import { useLanguage } from '../../shared/language'
import { SoundButton } from './SoundButton'
import { StepLayout } from './StepLayout'
import { WordCard } from './WordCard'

interface MeetStepProps {
  word: Word
  onNext: (wasRight: boolean) => void
}

export function MeetStep({ word, onNext }: MeetStepProps) {
  const { t } = useLanguage()
  return (
    <StepLayout
      title={t.meet}
      footer={
        <Button
          onClick={() => {
            onNext(true)
          }}
        >
          {t.next}
        </Button>
      }
    >
      <WordCard word={word} />
      <SoundButton url={word.audioUrl} />
    </StepLayout>
  )
}
