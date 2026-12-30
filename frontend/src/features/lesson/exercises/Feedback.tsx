import { useEffect, useRef, useState } from 'react'
import type { Word } from '../../../shared/api'
import { Button } from '../../../shared/Button'
import { useLanguage } from '../../../shared/language'
import styles from './Feedback.module.css'

interface FeedbackProps {
  word: Word
  wasRight: boolean
  onNext: (wasRight: boolean) => void
}

export function Feedback({ word, wasRight, onNext }: FeedbackProps) {
  const { language, t } = useLanguage()
  const [praise] = useState(() => t.praise[Math.floor(Math.random() * t.praise.length)])
  const box = useRef<HTMLDivElement>(null)

  useEffect(() => {
    box.current?.focus()
  }, [])

  return (
    <>
      <div ref={box} tabIndex={-1} className={wasRight ? styles.right : styles.wrong}>
        <p className={styles.title}>
          <span aria-hidden="true">{wasRight ? '✓ ' : '→ '}</span>
          {wasRight ? praise : t.wrong}
        </p>
        <p>
          <strong lang="ta">{word.tamil}</strong> <span lang="ta-Latn">({word.latin})</span>{' '}
          {word.meaning[language]}
        </p>
      </div>
      <Button
        onClick={() => {
          onNext(wasRight)
        }}
      >
        {t.next}
      </Button>
    </>
  )
}
