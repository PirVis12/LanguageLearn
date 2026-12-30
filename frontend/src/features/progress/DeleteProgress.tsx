import { useId, useRef } from 'react'
import { Button } from '../../shared/Button'
import { useLanguage } from '../../shared/language'
import styles from './DeleteProgress.module.css'
import { deleteProgress } from './progress'

export function DeleteProgress({ onDeleted }: { onDeleted: () => void }) {
  const { t } = useLanguage()
  const dialog = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  const textId = useId()

  function confirm() {
    deleteProgress()
    dialog.current?.close()
    onDeleted()
  }

  return (
    <>
      <Button look="quiet" onClick={() => dialog.current?.showModal()}>
        {t.deleteProgress}
      </Button>
      <dialog
        ref={dialog}
        aria-labelledby={titleId}
        aria-describedby={textId}
        className={styles.dialog}
      >
        <h2 id={titleId}>{t.areYouSure}</h2>
        <p id={textId}>{t.deleteProgressText}</p>
        {/* Cancel comes first, so it has focus when the dialog opens. */}
        <div className={styles.buttons}>
          <Button look="quiet" onClick={() => dialog.current?.close()}>
            {t.cancel}
          </Button>
          <Button onClick={confirm}>{t.confirmDelete}</Button>
        </div>
      </dialog>
    </>
  )
}
