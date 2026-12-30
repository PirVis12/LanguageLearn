import { useId, useRef, useState } from 'react'
import { Button } from './Button'
import styles from './ConfirmButton.module.css'
import { useLanguage } from './language'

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
}

/** A button that asks "Are you sure?" first. */
export function ConfirmButton({
  label,
  description,
  text,
  confirm,
  onConfirm,
  onDone,
}: ConfirmButtonProps) {
  const { t } = useLanguage()
  const dialog = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  const textId = useId()
  const [failed, setFailed] = useState(false)
  const [busy, setBusy] = useState(false)

  async function run() {
    if (busy) return
    setBusy(true)
    setFailed(false)
    try {
      await onConfirm()
      dialog.current?.close()
      onDone()
    } catch {
      setFailed(true)
    }
    setBusy(false)
  }

  return (
    <>
      <Button
        look="quiet"
        aria-label={description}
        onClick={() => {
          setFailed(false)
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
      >
        <h2 id={titleId}>{t.areYouSure}</h2>
        <p id={textId}>{text}</p>
        <div role="alert">{failed && <p>{t.loadFailed}</p>}</div>
        <div aria-live="polite">{busy && <p>{t.loading}</p>}</div>
        {/* Cancel comes first, so it has focus when the dialog opens. */}
        <div className={styles.buttons}>
          <Button look="quiet" disabled={busy} onClick={() => dialog.current?.close()}>
            {t.cancel}
          </Button>
          <Button onClick={() => void run()}>{confirm}</Button>
        </div>
      </dialog>
    </>
  )
}
