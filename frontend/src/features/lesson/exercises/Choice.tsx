import { useState, type ReactNode } from 'react'
import type { Word } from '../../../shared/api'
import { StepLayout } from '../StepLayout'
import styles from './Choice.module.css'
import type { ExerciseProps } from './exercise'
import { Feedback } from './Feedback'
import { NextButton } from './NextButton'

interface ChoiceProps extends ExerciseProps {
  title: string
  /** What the child is asked about. */
  prompt: ReactNode
  renderOption: (option: Word) => ReactNode
  hint: ReactNode
  /** Options below each other, for text. Otherwise they are side by side, for pictures. */
  stacked?: boolean
}

/** The shared part of every exercise where the child chooses the word that fits. */
export function Choice(props: ChoiceProps) {
  const { word, options, title, prompt, hint, renderOption, stacked = false, onNext } = props
  const [chosen, setChosen] = useState<string>()
  const answered = chosen !== undefined

  function look(option: Word) {
    if (!answered) return styles.option
    if (option.id === word.id) return styles.answer
    return option.id === chosen ? styles.mistake : styles.faded
  }

  return (
    <StepLayout
      title={title}
      prompt={prompt}
      answer={answered ? (chosen === word.id ? 'right' : 'wrong') : undefined}
      message={answered ? <Feedback word={word} wasRight={chosen === word.id} /> : hint}
      button={
        <NextButton
          disabled={!answered}
          onNext={() => {
            onNext(chosen === word.id)
          }}
        />
      }
    >
      <div className={stacked ? styles.stacked : styles.options}>
        {options.map((option) => (
          <button
            key={option.id}
            type="button"
            className={look(option)}
            disabled={answered}
            onClick={() => {
              setChosen(option.id)
            }}
          >
            {renderOption(option)}
            {answered && option.id === word.id && (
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
