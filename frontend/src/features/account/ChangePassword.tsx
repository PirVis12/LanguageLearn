import { useState, type SyntheticEvent } from 'react'
import { changePassword } from '../../shared/api'
import { Button } from '../../shared/Button'
import { focusOnMount } from '../../shared/focusOnMount'
import { useLanguage } from '../../shared/language'
import { Problem } from '../../shared/Problem'
import styles from './AccountPage.module.css'
import { explain, isAllowed, isLoggedOut } from './password'
import { PasswordField } from './PasswordField'

interface ChangePasswordProps {
  username: string
  onDone: () => void
  onLoggedOut: () => void
  onCancel: () => void
}

export function ChangePassword({ username, onDone, onLoggedOut, onCancel }: ChangePasswordProps) {
  const { t } = useLanguage()
  const [old, setOld] = useState('')
  const [next, setNext] = useState('')
  const [visible, setVisible] = useState(false)
  const [problem, setProblem] = useState<string>()
  const [sending, setSending] = useState(false)

  async function save(event: SyntheticEvent) {
    event.preventDefault()
    if (sending) return
    if (!isAllowed(next)) {
      setProblem(t.account.passwordRule)
      return
    }
    setProblem(undefined)
    setSending(true)
    try {
      await changePassword(old, next)
      onDone()
    } catch (error) {
      if (isLoggedOut(error)) {
        onLoggedOut()
        return
      }
      setProblem(explain(error, t))
      setSending(false)
    }
  }

  return (
    <form className={styles.section} onSubmit={(event) => void save(event)} noValidate>
      <h3 ref={focusOnMount} tabIndex={-1}>
        {t.account.changePassword}
      </h3>
      {/* So that a password manager knows which account to update. */}
      <input hidden readOnly name="username" autoComplete="username" value={username} />
      <PasswordField
        label={t.account.oldPassword}
        value={old}
        onChange={setOld}
        visible={visible}
      />
      <PasswordField
        label={t.account.newPassword}
        value={next}
        onChange={setNext}
        visible={visible}
        isNew
        describedBy="new-password-rule"
      />
      <p id="new-password-rule">
        {t.account.passwordRule} {t.account.remember}
      </p>
      <label className={styles.show}>
        <input
          type="checkbox"
          checked={visible}
          onChange={() => {
            setVisible(!visible)
          }}
        />
        {t.account.showPasswords}
      </label>
      <Problem text={problem} />
      <div className={styles.buttons}>
        <Button type="submit" aria-disabled={sending}>
          {t.account.savePassword}
        </Button>
        <Button look="quiet" onClick={onCancel}>
          {t.cancel}
        </Button>
      </div>
    </form>
  )
}
