import { useState } from 'react'
import { deleteAccount, getChildren } from '../../shared/api'
import { ConfirmButton } from '../../shared/ConfirmButton'
import { useLanguage } from '../../shared/language'
import { usePlayers } from '../players/players'
import { forgetChild } from '../progress/childCopy'
import { explain } from './password'
import { PasswordField } from './PasswordField'

export function DeleteAccount({ onDeleted }: { onDeleted: () => void }) {
  const { t } = useLanguage()
  const { forget } = usePlayers()
  const [password, setPassword] = useState('')

  return (
    <ConfirmButton
      label={t.account.delete}
      text={t.account.deleteText}
      confirm={t.confirmDelete}
      explain={(error) => explain(error, t)}
      onConfirm={async () => {
        const children = await getChildren()
        await deleteAccount(password)
        forget()
        for (const child of children) await forgetChild(child.id)
      }}
      onDone={onDeleted}
      onClose={() => {
        setPassword('')
      }}
    >
      <PasswordField label={t.account.password} value={password} onChange={setPassword} />
    </ConfirmButton>
  )
}
