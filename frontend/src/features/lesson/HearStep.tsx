import { useState } from 'react'
import type { Word } from '../../shared/api'
import { useLanguage } from '../../shared/language'
import { Feedback } from './Feedback'
import { optionClass } from './optionClass'
import styles from './options.module.css'
import { SoundButton } from './SoundButton'
import { StepLayout } from './StepLayout'

interface HearStepProps {
  word: Word
  options: Word[]
  onNext: (wasRight: boolean) => void
}

/** One sound, three pictures. */
export function HearStep({ word, options, onNext }: HearStepProps) {
  const { language, t } = useLanguage()
  const [chosen, setChosen] = useState<string>()

  return (
    <StepLayout
      title={t.hear}
      footer={
        chosen !== undefined && (
          <Feedback word={word} wasRight={chosen === word.id} onNext={onNext} />
        )
      }
    >
      <SoundButton url={word.audioUrl} />
      <div className={styles.options}>
        {options.map((option) => (
          <button
            key={option.id}
            type="button"
            className={optionClass(
              option.id === word.id,
              option.id === chosen,
              chosen !== undefined,
            )}
            disabled={chosen !== undefined}
            onClick={() => {
              setChosen(option.id)
            }}
          >
            <img src={option.pictureUrl} alt={option.meaning[language]} />
            {chosen !== undefined && option.id === word.id && (
              <span className={styles.mark} aria-hidden="true">
                ✓
              </span>
            )}
          </button>
        ))}
      </div>
    </StepLayout>
  )
}
