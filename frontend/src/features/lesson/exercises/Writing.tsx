import { useRef, useState } from 'react'
import type { Word } from '../../../shared/api'
import { Button } from '../../../shared/Button'
import { useLanguage } from '../../../shared/language'
import { shuffle } from '../lessonSteps'
import { StepLayout } from '../StepLayout'
import choice from './Choice.module.css'
import type { ExerciseProps } from './exercise'
import { Feedback } from './Feedback'
import { StartHint } from './Hint'
import { lettersOf, rightLetters, startOf } from './letters'
import { NextButton } from './NextButton'
import styles from './writing.module.css'
import { WrittenWord } from './WrittenWord'

interface WritingProps extends ExerciseProps {
  title: string
  /** Letters that do not belong in the word. */
  extra: (word: Word, options: Word[]) => string[]
  /** Without the Latin spelling, and with help to see and correct what is written. */
  fromMemory?: boolean
}

/** The shared part of the exercises where the child writes a word by tapping its letters. */
export function Writing(props: WritingProps) {
  const { word, options, title, extra, fromMemory = false, onNext } = props
  const { language, t } = useLanguage()
  const [tiles] = useState(() => shuffle([...lettersOf(word.tamil), ...extra(word, options)]))
  /** Positions in tiles, in the order the child chose them. */
  const [chosen, setChosen] = useState<number[]>([])
  const tilesBox = useRef<HTMLDivElement>(null)
  const [answered, setAnswered] = useState(false)
  const letters = chosen.map((index) => tiles[index] ?? '')
  const wasRight = letters.join('') === word.tamil

  return (
    <StepLayout
      title={title}
      prompt={
        <>
          <img className={choice.picture} src={word.pictureUrl} alt="" />
          <p className={styles.meaning}>
            {word.meaning[language]}
            {!fromMemory && <span lang="ta-Latn"> ({word.latin})</span>}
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
      <div className={fromMemory ? styles.withRemove : styles.alone}>
        <WrittenWord
          tiles={tiles}
          chosen={chosen}
          tilesBox={tilesBox}
          right={fromMemory && answered ? rightLetters(letters, lettersOf(word.tamil)) : undefined}
        />
        {fromMemory && (
          <button
            type="button"
            className={styles.remove}
            aria-label={t.removeLetter}
            disabled={answered}
            // Not disabled when it is empty, because then the keyboard would lose its place.
            aria-disabled={answered || chosen.length === 0}
            onClick={() => {
              setChosen(chosen.slice(0, -1))
            }}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M8 5h12v14H8l-6-7ZM11 9l6 6M17 9l-6 6" />
            </svg>
          </button>
        )}
      </div>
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
