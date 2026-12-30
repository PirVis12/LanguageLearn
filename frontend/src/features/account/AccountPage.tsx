import { useState, type SyntheticEvent } from 'react'
import { ApiError, createAccount, getAccount, logIn, logOut } from '../../shared/api'
import { Button } from '../../shared/Button'
import { focusOnMount } from '../../shared/focusOnMount'
import { useLanguage } from '../../shared/language'
import { Message } from '../../shared/Message'
import type { Texts } from '../../shared/texts'
import { useLoad } from '../../shared/useLoad'
import { Children } from '../players/Children'
import { usePlayers } from '../players/players'
import { forgetChild, sendEverything } from '../progress/childCopy'
import styles from './AccountPage.module.css'

// The same rules as in AccountService, so that most mistakes are explained before sending.
const USERNAME = /^[\p{L}\p{M}\p{N}._-]{3,30}$/u
const MIN_PASSWORD_LENGTH = 12
const MAX_PASSWORD_BYTES = 72

/** For adults. The app works without an account. */
export function AccountPage() {
  const { t } = useLanguage()
  const account = useLoad(getAccount)

  if (account.status === 'loading') return <Message text={t.loading} />
  if (account.status === 'failed') {
    return <Message text={t.loadFailed} action={{ label: t.tryAgain, onClick: account.retry }} />
  }
  return <Account loggedInAs={account.data.username} />
}

function Account({ loggedInAs }: { loggedInAs: string | null }) {
  const [username, setUsername] = useState(loggedInAs)
  const [isNew, setIsNew] = useState(false)
  const { refresh } = usePlayers()

  if (username !== null) {
    return (
      <LoggedIn
        username={username}
        onLogOut={() => {
          setIsNew(false)
          setUsername(null)
          void refresh()
        }}
      />
    )
  }
  return (
    <AccountForm
      isNew={isNew}
      onSwitch={setIsNew}
      onLogIn={(name) => {
        setUsername(name)
        void refresh()
      }}
    />
  )
}

function LoggedIn({ username, onLogOut }: { username: string; onLogOut: () => void }) {
  const { t } = useLanguage()
  const [problem, setProblem] = useState<string>()
  const [unsent, setUnsent] = useState(false)
  const { list, forget } = usePlayers()

  /** The copies of the stars are removed, so that nothing about the children is left here. */
  async function leave(evenIfUnsent: boolean) {
    setProblem(undefined)
    const children = list.map((child) => child.id)
    try {
      if (!(await sendEverything(children)) && !evenIfUnsent) {
        setUnsent(true)
        setProblem(t.players.unsent)
        return
      }
      await logOut()
      forget()
      for (const child of children) await forgetChild(child)
      onLogOut()
    } catch {
      setProblem(t.loadFailed)
    }
  }

  return (
    <div className={styles.account}>
      <h1 ref={focusOnMount} tabIndex={-1} className={styles.title}>
        {t.account.title}
      </h1>
      <p>
        {t.account.loggedInAs} <strong>{username}</strong>
      </p>
      <Children />
      <Problem text={problem} />
      <Button look="quiet" onClick={() => void leave(unsent)}>
        {unsent ? t.players.logOutAnyway : t.account.logOut}
      </Button>
    </div>
  )
}

interface AccountFormProps {
  isNew: boolean
  onSwitch: (isNew: boolean) => void
  onLogIn: (username: string) => void
}

function AccountForm({ isNew, onSwitch, onLogIn }: AccountFormProps) {
  const { t } = useLanguage()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [visible, setVisible] = useState(false)
  const [problem, setProblem] = useState<string>()
  const [sending, setSending] = useState(false)

  async function send(event: SyntheticEvent) {
    event.preventDefault()
    if (sending) return
    if (isNew && !USERNAME.test(username.trim().normalize('NFKC'))) {
      setProblem(t.account.usernameRule)
      return
    }
    if (isNew && !isAllowed(password)) {
      setProblem(t.account.passwordRule)
      return
    }
    setProblem(undefined)
    setSending(true)
    try {
      if (isNew) {
        await createAccount(username, password)
        // The account exists from here, so if the login fails, that is the only thing to try again.
        onSwitch(false)
      }
      await logIn(username, password)
      const account = await getAccount()
      if (account.username === null) throw new Error('The login was not kept')
      onLogIn(account.username)
    } catch (error) {
      setProblem(explain(error, t))
      setSending(false)
    }
  }

  return (
    <form className={styles.account} onSubmit={(event) => void send(event)} noValidate>
      <h1 key={String(isNew)} ref={focusOnMount} tabIndex={-1} className={styles.title}>
        {isNew ? t.account.create : t.account.logIn}
      </h1>
      <p>{t.account.about}</p>
      <label className={styles.field}>
        {t.account.username}
        <input
          name="username"
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          aria-describedby={isNew ? 'username-rule' : undefined}
          value={username}
          onChange={(event) => {
            setUsername(event.target.value)
          }}
        />
      </label>
      {isNew && <p id="username-rule">{t.account.usernameRule}</p>}
      <label className={styles.field}>
        {t.account.password}
        <input
          name="password"
          type={visible ? 'text' : 'password'}
          autoComplete={isNew ? 'new-password' : 'current-password'}
          autoCapitalize="none"
          spellCheck={false}
          aria-describedby={isNew ? 'password-rule' : undefined}
          value={password}
          onChange={(event) => {
            setPassword(event.target.value)
          }}
        />
      </label>
      {isNew && (
        <p id="password-rule">
          {t.account.passwordRule} {t.account.remember}
        </p>
      )}
      <label className={styles.show}>
        <input
          type="checkbox"
          checked={visible}
          onChange={() => {
            setVisible(!visible)
          }}
        />
        {t.account.showPassword}
      </label>
      <Problem text={problem} />
      <Button type="submit" aria-disabled={sending}>
        {isNew ? t.account.create : t.account.logIn}
      </Button>
      <Button
        look="quiet"
        onClick={() => {
          setProblem(undefined)
          onSwitch(!isNew)
        }}
      >
        {isNew ? t.account.haveAccount : t.account.create}
      </Button>
    </form>
  )
}

/** Always on the page, because some screen readers miss an alert that is added with its text. */
function Problem({ text }: { text: string | undefined }) {
  return (
    <div role="alert" className={styles.alert}>
      {text !== undefined && <p>{text}</p>}
    </div>
  )
}

function isAllowed(password: string) {
  return (
    Array.from(password).length >= MIN_PASSWORD_LENGTH &&
    new TextEncoder().encode(password).length <= MAX_PASSWORD_BYTES
  )
}

function explain(error: unknown, t: Texts) {
  if (!(error instanceof ApiError)) return t.loadFailed
  switch (error.status) {
    case 400:
      return `${t.account.usernameRule} ${t.account.passwordRule}`
    case 401:
      return t.account.wrong
    case 409:
      return t.account.taken
    case 429:
      return t.account.wait(Math.ceil((error.retryAfter ?? 60) / 60))
    default:
      return t.loadFailed
  }
}
