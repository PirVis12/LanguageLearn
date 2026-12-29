import { Button } from '../../../shared/Button'
import { useLanguage } from '../../../shared/language'
import { StepLayout } from '../StepLayout'
import { WordCard } from '../WordCard'
import type { Exercise, ExerciseProps } from './exercise'

function Meet({ word, onNext }: ExerciseProps) {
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
    </StepLayout>
  )
}

/** Shows a new word with its picture and meaning. */
export const meet: Exercise = { id: 'meet', optionCount: 0, View: Meet }
