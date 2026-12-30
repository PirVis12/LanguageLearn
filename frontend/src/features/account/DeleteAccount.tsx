import { useRef, useState } from 'react'
import { deleteAccount, getChildren } from '../../shared/api'
import { ConfirmButton } from '../../shared/ConfirmButton'
import { useLanguage } from '../../shared/language'
import { usePlayers } from '../players/players'
import { forgetChild } from '../progress/childCopy'
import { explain, isLoggedOut } from './password'
import { PasswordField } from './PasswordField'

interface DeleteAccountProps {
  onDeleted: () => void
  onLoggedOut: () => void
}

export function DeleteAccount({ onDeleted, onLoggedOut }: DeleteAccountProps) {
  const { t } = useLanguage()
  const { forget } = usePlayers()
  const [password, setPassword] = useState('')
  const loggedOut = useRef(false)

  /** Then there is nothing to try again, so the dialog closes. */
  function noteLogout(error: unknown) {
    if (!isLoggedOut(error)) throw error
    loggedOut.current = true
  }

  return (
    <ConfirmButton
      label={t.account.delete}
      text={t.account.deleteText}
      confirm={t.confirmDelete}
      explain={(error) => explain(error, t)}
      onConfirm={async () => {
        const children = await getChildren().catch(noteLogout)
        if (children) await deleteAccount(password).catch(noteLogout)
        if (loggedOut.current || !children) return
        forget()
        for (const child of children) await forgetChild(child.id)
      }}
      onDone={() => {
        if (loggedOut.current) onLoggedOut()
        else onDeleted()
      }}
      onClose={() => {
        setPassword('')
      }}
    >
      <PasswordField label={t.account.password} value={password} onChange={setPassword} />
    </ConfirmButton>
  )
}
