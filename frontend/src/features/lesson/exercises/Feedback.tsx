import { useEffect, useRef, useState, type ReactNode } from 'react'
import type { Word } from '../../../shared/api'
import { useLanguage } from '../../../shared/language'
import styles from './Feedback.module.css'

interface FeedbackProps {
  /** The right answer, or a text when it was about more than one word. */
  word: Word | string
  wasRight: boolean
}

export function Feedback({ word, wasRight }: FeedbackProps) {
  const { language, t } = useLanguage()
  const [praise] = useState(() => t.praise[Math.floor(Math.random() * t.praise.length)])
  const box = useRef<HTMLDivElement>(null)

  useEffect(() => {
    box.current?.focus()
  }, [])

  const answer: ReactNode =
    typeof word === 'string' ? (
      word
    ) : (
      <>
        <strong lang="ta">{word.tamil}</strong> <span lang="ta-Latn">({word.latin})</span>{' '}
        {word.meaning[language]}
      </>
    )
  return (
    <div ref={box} tabIndex={-1} className={wasRight ? styles.right : styles.wrong}>
      <p className={styles.title}>
        <span aria-hidden="true">{wasRight ? '✓ ' : '→ '}</span>
        {wasRight ? praise : t.wrong}
      </p>
      <p>{answer}</p>
    </div>
  )
}
