import { ConfirmButton } from '../../shared/ConfirmButton'
import { useLanguage } from '../../shared/language'
import { deleteProgress } from './progress'

interface DeleteProgressProps {
  /** Whose stars, when a child on the account plays. */
  nickname: string | undefined
  onDeleted: () => void
}

export function DeleteProgress({ nickname, onDeleted }: DeleteProgressProps) {
  const { t } = useLanguage()
  return (
    <ConfirmButton
      label={t.deleteProgress}
      text={nickname === undefined ? t.deleteProgressText : t.players.deleteProgressText(nickname)}
      confirm={t.confirmDelete}
      onConfirm={deleteProgress}
      onDone={onDeleted}
    />
  )
}
