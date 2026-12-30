import { useId, useRef, useState, type SubmitEvent } from 'react'
import { Button } from '../../shared/Button'
import { useLanguage } from '../../shared/language'
import styles from './DeleteProgress.module.css'
import { deleteProgress } from './progress'

/** A multiplication from 6 × 6 to 9 × 9, which a young child cannot answer by tapping around. */
function newQuestion() {
  const factor = () => 6 + Math.floor(Math.random() * 4)
  return { a: factor(), b: factor() }
}

export function DeleteProgress({ onDeleted }: { onDeleted: () => void }) {
  const { t } = useLanguage()
  const dialog = useRef<HTMLDialogElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const titleId = useId()
  const [question, setQuestion] = useState(newQuestion)
  const [answer, setAnswer] = useState('')
  const [wrong, setWrong] = useState(false)

  function ask(afterWrongAnswer: boolean) {
    setQuestion(newQuestion())
    setAnswer('')
    setWrong(afterWrongAnswer)
  }

  function confirm(event: SubmitEvent) {
    event.preventDefault()
    if (Number(answer) !== question.a * question.b) {
      ask(true)
      input.current?.focus()
      return
    }
    deleteProgress()
    dialog.current?.close()
    onDeleted()
  }

  return (
    <>
      <Button
        look="quiet"
        onClick={() => {
          ask(false)
          dialog.current?.showModal()
        }}
      >
        {t.deleteProgress}
      </Button>
      <dialog ref={dialog} aria-labelledby={titleId} className={styles.dialog}>
        <form onSubmit={confirm} className={styles.form}>
          <h2 id={titleId}>{t.deleteProgressTitle}</h2>
          <p>{t.deleteProgressText}</p>
          {wrong && (
            <p role="alert" className={styles.wrong}>
              {t.deleteProgressWrong}
            </p>
          )}
          <label className={styles.question}>
            {t.deleteProgressQuestion(question.a, question.b)}
            <input
              ref={input}
              inputMode="numeric"
              autoComplete="off"
              value={answer}
              onChange={(event) => {
                setAnswer(event.target.value)
              }}
            />
          </label>
          <div className={styles.buttons}>
            <Button look="quiet" onClick={() => dialog.current?.close()}>
              {t.cancel}
            </Button>
            <Button type="submit">{t.confirmDelete}</Button>
          </div>
        </form>
      </dialog>
    </>
  )
}
