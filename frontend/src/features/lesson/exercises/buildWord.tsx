import { useRef, useState } from 'react'
import { Button } from '../../../shared/Button'
import { useLanguage } from '../../../shared/language'
import { shuffle } from '../lessonSteps'
import { StepLayout } from '../StepLayout'
import choice from './Choice.module.css'
import type { Exercise, ExerciseProps } from './exercise'
import { Feedback } from './Feedback'
import { StartHint } from './Hint'
import { extraLetters, lettersOf, startOf } from './letters'
import { NextButton } from './NextButton'
import styles from './writing.module.css'
import { WrittenWord } from './WrittenWord'

function BuildWord({ word, options, onNext }: ExerciseProps) {
  const { language, t } = useLanguage()
  const [tiles] = useState(() =>
    shuffle([...lettersOf(word.tamil), ...extraLetters(word, options)]),
  )
  /** Positions in tiles, in the order the child chose them. */
  const [chosen, setChosen] = useState<number[]>([])
  const tilesBox = useRef<HTMLDivElement>(null)
  const [answered, setAnswered] = useState(false)
  const written = chosen.map((index) => tiles[index]).join('')
  const wasRight = written === word.tamil

  return (
    <StepLayout
      title={t.buildWord}
      prompt={
        <>
          <img className={choice.picture} src={word.pictureUrl} alt="" />
          <p className={styles.meaning}>
            {word.meaning[language]} <span lang="ta-Latn">({word.latin})</span>
          </p>
        </>
      }
      answer={answered ? (wasRight ? 'right' : 'wrong') : undefined}
      message={
        answered ? (
          <Feedback word={word} wasRight={wasRight} />
        ) : (
          <StartHint start={startOf(word.tamil, [])} />
        )
      }
      button={
        answered ? (
          <NextButton
            onNext={() => {
              onNext(wasRight)
            }}
          />
        ) : (
          <Button
            disabled={chosen.length === 0}
            onClick={() => {
              setAnswered(true)
            }}
          >
            {t.check}
          </Button>
        )
      }
    >
      <WrittenWord tiles={tiles} chosen={chosen} tilesBox={tilesBox} />
      <div ref={tilesBox} className={styles.tiles}>
        {tiles.map((letter, index) => {
          const used = chosen.includes(index)
          return (
            <button
              key={index}
              type="button"
              lang="ta"
              aria-pressed={used}
              disabled={answered}
              onClick={() => {
                setChosen(used ? chosen.filter((other) => other !== index) : [...chosen, index])
              }}
            >
              {letter}
            </button>
          )
        })}
      </div>
    </StepLayout>
  )
}

/** Translate into Tamil by tapping the letters in order. A second tap takes a letter away. */
export const buildWord: Exercise = { id: 'build-word', optionCount: 3, View: BuildWord }
