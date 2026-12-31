import { useEffect, useRef, useState, type ReactNode } from 'react'
import type { Word } from '../../../shared/api'
import { Button } from '../../../shared/Button'
import { useLanguage } from '../../../shared/language'
import styles from './Hint.module.css'

/** Describes the word in Tamil. For exercises where the child has to know what it means. */
export function MeaningHint({ word: { hint } }: { word: Word }) {
  const { t } = useLanguage()
  if (!hint) return null
  return (
    <Hint>
      <strong lang="ta">{hint.tamil}</strong>
      <span lang="ta-Latn">{hint.latin}</span>
      {!hint.approved && <span className={styles.notApproved}>{t.notApproved}</span>}
    </Hint>
  )
}

/** Shows how the word starts. For exercises where the child has to find or write it. */
export function StartHint({ start }: { start: string | null }) {
  const { t } = useLanguage()
  if (start === null) return null
  return (
    <Hint>
      <span>
        {t.startsWith} <strong lang="ta">{start}</strong>
      </span>
    </Hint>
  )
}

/** A button that turns into the hint. Using it costs nothing. */
function Hint({ children }: { children: ReactNode }) {
  const { t } = useLanguage()
  const [open, setOpen] = useState(false)
  const text = useRef<HTMLParagraphElement>(null)

  useEffect(() => {
    if (!open) return
    // The button that had focus is gone.
    text.current?.focus()
    // Firefox does not scroll to it if a part of it is in view.
    text.current?.scrollIntoView({ block: 'nearest' })
  }, [open])

  if (open) {
    return (
      <p ref={text} tabIndex={-1} className={styles.text} data-hint>
        {children}
      </p>
    )
  }
  return (
    <Button
      look="quiet"
      onClick={() => {
        setOpen(true)
      }}
    >
      <span className={styles.label}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M8 17C4 13 4 3 12 3s8 10 4 14Z" className={styles.bulb} />
          <path d="M9 20h6M10 22.5h4" />
        </svg>
        {t.hint}
      </span>
    </Button>
  )
}
