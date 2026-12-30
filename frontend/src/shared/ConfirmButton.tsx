import { useId, useRef, useState, type ReactNode, type SyntheticEvent } from 'react'
import { Button } from './Button'
import styles from './ConfirmButton.module.css'
import { useLanguage } from './language'
import { Problem } from './Problem'

interface ConfirmButtonProps {
  label: string
  /** For screen readers, when the same label is used many times on a page. */
  description?: string
  /** What happens, and what cannot be undone. */
  text: string
  confirm: string
  /** The dialog closes when this is done. It stays open with a message if it fails. */
  onConfirm: () => Promise<void>
  /** Called after the dialog has closed, since nothing outside can get focus before that. */
  onDone: () => void
  /** What must be filled in first, such as a password. */
  children?: ReactNode
  explain?: (error: unknown) => string
  onClose?: () => void
}

/** A button that asks "Are you sure?" first. */
export function ConfirmButton(props: ConfirmButtonProps) {
  const { t } = useLanguage()
  const {
    label,
    description,
    text,
    confirm,
    onConfirm,
    onDone,
    children,
    explain = () => t.loadFailed,
    onClose,
  } = props
  const dialog = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  const textId = useId()
  const [problem, setProblem] = useState<string>()
  const [busy, setBusy] = useState(false)

  async function run(event: SyntheticEvent) {
    event.preventDefault()
    if (busy) return
    setBusy(true)
    setProblem(undefined)
    try {
      await onConfirm()
      dialog.current?.close()
      onDone()
    } catch (error) {
      setProblem(explain(error))
    }
    setBusy(false)
  }

  return (
    <>
      <Button
        look="quiet"
        aria-label={description}
        onClick={() => {
          setProblem(undefined)
          dialog.current?.showModal()
        }}
      >
        {label}
      </Button>
      <dialog
        ref={dialog}
        aria-labelledby={titleId}
        aria-describedby={textId}
        className={styles.dialog}
        // Escape. It is too late to stop what has been sent.
        onCancel={(event) => {
          if (busy) event.preventDefault()
        }}
        onClose={onClose}
      >
        <form onSubmit={(event) => void run(event)} noValidate>
          <h2 id={titleId}>{t.areYouSure}</h2>
          <p id={textId}>{text}</p>
          {children}
          <Problem text={problem} />
          <div aria-live="polite">{busy && <p>{t.loading}</p>}</div>
          {/* Cancel comes before the other button, so that one never has focus when the dialog opens. */}
          <div className={styles.buttons}>
            <Button look="quiet" disabled={busy} onClick={() => dialog.current?.close()}>
              {t.cancel}
            </Button>
            <Button type="submit">{confirm}</Button>
          </div>
        </form>
      </dialog>
    </>
  )
}
