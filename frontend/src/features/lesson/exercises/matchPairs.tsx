import { useState } from 'react'
import type { Word } from '../../../shared/api'
import { useLanguage } from '../../../shared/language'
import { shuffle } from '../lessonSteps'
import { StepLayout } from '../StepLayout'
import type { Exercise, ExerciseProps } from './exercise'
import { Feedback } from './Feedback'
import styles from './matchPairs.module.css'
import { NextButton } from './NextButton'
import { TamilWord } from './TamilWord'

type Side = 'word' | 'picture'

function MatchPairs({ options, onNext }: ExerciseProps) {
  const { language, t } = useLanguage()
  const [words] = useState(() => shuffle(options))
  const [chosen, setChosen] = useState<{ side: Side; id: string }>()
  const [found, setFound] = useState<string[]>([])
  const [missed, setMissed] = useState(false)
  const [notice, setNotice] = useState<string>()
  const done = found.length === options.length

  function press(side: Side, { id, latin, meaning }: Word) {
    if (found.includes(id)) return
    if (chosen?.side !== side) {
      if (!chosen) {
        setChosen({ side, id })
        setNotice(undefined)
      } else if (chosen.id === id) {
        setFound([...found, id])
        setChosen(undefined)
        setNotice(t.pairFound(latin, meaning[language]))
      } else {
        // The first choice stays, so the child only has to find another one for it.
        setMissed(true)
        setNotice(t.pairWrong)
      }
      return
    }
    setChosen(chosen.id === id ? undefined : { side, id })
    setNotice(undefined)
  }

  function button(side: Side, option: Word) {
    const isFound = found.includes(option.id)
    return (
      <button
        key={option.id}
        type="button"
        className={isFound ? styles.found : styles.option}
        aria-pressed={chosen?.side === side && chosen.id === option.id}
        // Not disabled, because then somebody who uses a keyboard would lose their place.
        aria-disabled={isFound}
        onClick={() => {
          press(side, option)
        }}
      >
        {side === 'word' ? (
          <TamilWord word={option} />
        ) : (
          <img src={option.pictureUrl} alt={option.meaning[language]} />
        )}
        {isFound && (
          <span className={styles.mark} aria-hidden="true">
            ✓
          </span>
        )}
      </button>
    )
  }

  return (
    <StepLayout
      title={t.matchPairs}
      prompt={<p>{t.matchPairsHow}</p>}
      answer={done ? 'right' : undefined}
      message={
        done ? (
          <Feedback word={t.allPairs} wasRight />
        ) : (
          <p role="status" className={styles.notice}>
            {notice}
          </p>
        )
      }
      button={
        <NextButton
          disabled={!done}
          onNext={() => {
            onNext(!missed)
          }}
        />
      }
    >
      <div className={styles.pairs}>
        <div className={styles.side}>{words.map((option) => button('word', option))}</div>
        <div className={styles.side}>{options.map((option) => button('picture', option))}</div>
      </div>
    </StepLayout>
  )
}

/** Find the picture that belongs to each word, with all the words of the lesson on one screen. */
export const matchPairs: Exercise = { id: 'match-pairs', optionCount: 'all', View: MatchPairs }
