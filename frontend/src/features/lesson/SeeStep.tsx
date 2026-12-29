import { useState } from 'react'
import type { Word } from '../../shared/api'
import { Button } from '../../shared/Button'
import { useLanguage } from '../../shared/language'
import { Feedback } from './Feedback'
import { optionClass } from './optionClass'
import styles from './options.module.css'
import { SpeakerIcon } from './SpeakerIcon'
import { StepLayout } from './StepLayout'
import { useSound } from './useSound'

interface SeeStepProps {
  word: Word
  options: Word[]
  onNext: (wasRight: boolean) => void
}

/** One picture, three sounds. A tap plays and selects, and a second button confirms. */
export function SeeStep({ word, options, onNext }: SeeStepProps) {
  const { language, t } = useLanguage()
  const { play, stop, failed } = useSound()
  const [selected, setSelected] = useState<string>()
  const [answered, setAnswered] = useState(false)

  return (
    <StepLayout
      title={t.see}
      footer={
        answered ? (
          <Feedback word={word} wasRight={selected === word.id} onNext={onNext} />
        ) : (
          <Button
            disabled={selected === undefined}
            onClick={() => {
              stop()
              setAnswered(true)
            }}
          >
            {t.chooseSound}
          </Button>
        )
      }
    >
      <img className={styles.prompt} src={word.pictureUrl} alt={word.meaning[language]} />
      <div className={styles.options}>
        {options.map((option, index) => (
          <button
            key={option.id}
            type="button"
            className={optionClass(option.id === word.id, option.id === selected, answered)}
            aria-label={t.sound(index + 1)}
            aria-pressed={option.id === selected}
            disabled={answered}
            onClick={() => {
              setSelected(option.id)
              if (option.audioUrl !== null) void play(option.audioUrl)
            }}
          >
            <SpeakerIcon />
            {answered && option.id === word.id && (
              <span className={styles.mark} aria-hidden="true">
                ✓
              </span>
            )}
          </button>
        ))}
      </div>
      {failed && <p role="alert">{t.soundFailed}</p>}
    </StepLayout>
  )
}
