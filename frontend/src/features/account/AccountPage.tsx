import { useRef, useState, type SyntheticEvent } from 'react'
import {
  createAccount,
  getAccount,
  getAccountData,
  getChildren,
  logIn,
  logOut,
} from '../../shared/api'
import { Button } from '../../shared/Button'
import { focusOnMount } from '../../shared/focusOnMount'
import { useLanguage } from '../../shared/language'
import { Message } from '../../shared/Message'
import form from '../../shared/form.module.css'
import { Problem } from '../../shared/Problem'
import { useLoad } from '../../shared/useLoad'
import { JoinClassroom } from '../classroom/JoinClassroom'
import { Children } from '../players/Children'
import { usePlayers } from '../players/players'
import { forgetChild, sendEverything } from '../progress/childCopy'
import styles from './AccountPage.module.css'
import { ChangePassword } from './ChangePassword'
import { DeleteAccount } from './DeleteAccount'
import { explain, isAllowed, isLoggedOut } from './password'
import { PasswordField } from './PasswordField'
import { StoredData } from './StoredData'

// The same rule as in AccountService, so that most mistakes are explained before sending.
const USERNAME = /^[\p{L}\p{M}\p{N}._-]{3,30}$/u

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
  const [notice, setNotice] = useState('')
  const { t } = useLanguage()
  const { refresh } = usePlayers()

  function leave(text: string) {
    setNotice(text)
    setIsNew(false)
    setUsername(null)
    void refresh()
  }

  if (username !== null) {
    return (
      <LoggedIn
        username={username}
        onLogOut={() => {
          leave('')
        }}
        onDeleted={() => {
          leave(t.account.deleted)
        }}
        onLoggedOut={() => {
          leave(t.account.loggedOut)
        }}
      />
    )
  }
  return (
    <AccountForm
      notice={notice}
      isNew={isNew}
      onSwitch={setIsNew}
      onLogIn={(name) => {
        setUsername(name)
        void refresh()
      }}
    />
  )
}

interface LoggedInProps {
  username: string
  onLogOut: () => void
  onDeleted: () => void
  onLoggedOut: () => void
}

function LoggedIn({ username, onLogOut, onDeleted, onLoggedOut }: LoggedInProps) {
  const { t } = useLanguage()
  const [problem, setProblem] = useState<string>()
  const [logoutProblem, setLogoutProblem] = useState<string>()
  const [unsent, setUnsent] = useState(false)
  const [changing, setChanging] = useState(false)
  /** Counts what has changed in the list of everything that is stored. */
  const [changes, setChanges] = useState(0)
  const [notice, setNotice] = useState('')
  const control = useRef<HTMLHeadingElement>(null)
  const { forget } = usePlayers()

  /** The form that had focus is gone. */
  function closeForm(text: string) {
    setChanging(false)
    setNotice(text)
    control.current?.focus()
  }

  async function download() {
    setProblem(undefined)
    try {
      const data = JSON.stringify(await getAccountData(), null, 2)
      const url = URL.createObjectURL(new Blob([data], { type: 'application/json' }))
      const link = document.createElement('a')
      link.href = url
      link.download = 'tamizhlingo.json'
      link.click()
      // Not at once, because the browser may not have started to read it.
      setTimeout(() => {
        URL.revokeObjectURL(url)
      }, 60_000)
    } catch (error) {
      if (isLoggedOut(error)) onLoggedOut()
      else setProblem(t.loadFailed)
    }
  }

  /** The copies of the stars are removed, so that nothing about the children is left here. */
  async function leave(evenIfUnsent: boolean) {
    setLogoutProblem(undefined)
    try {
      // From the server, because the list on the screen may not have loaded yet.
      const children = (await getChildren()).map((child) => child.id)
      if (!(await sendEverything(children)) && !evenIfUnsent) {
        setUnsent(true)
        setLogoutProblem(t.players.unsent)
        return
      }
      await logOut()
      forget()
      for (const child of children) await forgetChild(child)
      onLogOut()
    } catch (error) {
      if (isLoggedOut(error)) onLoggedOut()
      else setLogoutProblem(t.loadFailed)
    }
  }

  return (
    <div className={styles.account}>
      <h1 ref={focusOnMount} tabIndex={-1} className={styles.title}>
        {t.account.title}
      </h1>
      {/* Above everything that loads, since a button that moves while it is pressed does nothing. */}
      <div className={styles.loggedIn}>
        <p>
          {t.account.loggedInAs} <strong>{username}</strong>
        </p>
        <Button look="quiet" onClick={() => void leave(unsent)}>
          {unsent ? t.players.logOutAnyway : t.account.logOut}
        </Button>
      </div>
      <Problem text={logoutProblem} />
      <Children />
      <JoinClassroom
        onChange={() => {
          setChanges(changes + 1)
        }}
        onLoggedOut={onLoggedOut}
      />
      <section className={styles.section}>
        <h2 ref={control} tabIndex={-1}>
          {t.account.control}
        </h2>
        <p role="status">{notice}</p>
        {changing && (
          <ChangePassword
            username={username}
            onLoggedOut={onLoggedOut}
            onDone={() => {
              setChanges(changes + 1)
              closeForm(t.account.passwordChanged)
            }}
            onCancel={() => {
              closeForm('')
            }}
          />
        )}
        <Problem text={problem} />
        <div className={styles.buttons}>
          {!changing && (
            <Button
              look="quiet"
              onClick={() => {
                setNotice('')
                setChanging(true)
              }}
            >
              {t.account.changePassword}
            </Button>
          )}
          <Button look="quiet" onClick={() => void download()}>
            {t.account.download}
          </Button>
          <DeleteAccount onDeleted={onDeleted} onLoggedOut={onLoggedOut} />
        </div>
      </section>
      <StoredData changes={changes} />
    </div>
  )
}

interface AccountFormProps {
  notice: string
  isNew: boolean
  onSwitch: (isNew: boolean) => void
  onLogIn: (username: string) => void
}

function AccountForm({ notice, isNew, onSwitch, onLogIn }: AccountFormProps) {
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
      <p role="status">{notice}</p>
      <p>{t.account.about}</p>
      <label className={form.field}>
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
      <PasswordField
        label={t.account.password}
        value={password}
        onChange={setPassword}
        isNew={isNew}
        visible={visible}
        describedBy={isNew ? 'password-rule' : undefined}
      />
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
