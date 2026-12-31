import { useCallback, useEffect, useRef, useState, type SyntheticEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import {
  acceptPupil,
  addClassroom,
  ApiError,
  changeCode,
  getClassrooms,
  removeClassroom,
  removePupil,
  renameClassroom,
  type Classroom,
  type Pupil,
} from '../../shared/api'
import { Button } from '../../shared/Button'
import { ConfirmButton } from '../../shared/ConfirmButton'
import form from '../../shared/form.module.css'
import { useLanguage } from '../../shared/language'
import { Message } from '../../shared/Message'
import { Problem } from '../../shared/Problem'
import { isLoggedOut } from '../account/password'
import { AnimalPicture } from '../players/AnimalPicture'
import styles from './classroom.module.css'
import { showCode } from './code'

const MAX_NAME = 40
/** The same as in ClassroomService. */
const MAX_CLASSROOMS = 10

type State =
  { status: 'loading' | 'failed' | 'loggedOut' } | { status: 'ready'; classrooms: Classroom[] }

/** Shows a text, moves focus because what had it can be gone, and gets the list again. */
type Finish = (text: string) => void

/** For teachers, which means any account that creates a classroom. */
export function ClassroomsPage() {
  const { t } = useLanguage()
  const navigate = useNavigate()
  const [state, setState] = useState<State>({ status: 'loading' })
  const [creating, setCreating] = useState(false)
  const [notice, setNotice] = useState('')
  const title = useRef<HTMLHeadingElement>(null)
  const latest = useRef(0)

  const refresh = useCallback(async (inBackground = false) => {
    const request = ++latest.current
    const next = await getClassrooms().then(
      (classrooms): State => ({ status: 'ready', classrooms }),
      (error: unknown): State => ({ status: isLoggedOut(error) ? 'loggedOut' : 'failed' }),
    )
    if (request !== latest.current) return
    // Nobody asked for this, so a form that is open is not taken away.
    if (inBackground && next.status === 'failed') return
    setState(next)
  }, [])

  useEffect(() => {
    title.current?.focus()
    // eslint-disable-next-line react-hooks/set-state-in-effect -- it is set when the answer comes
    void refresh()
    // Somebody can have logged out in another tab. Then the nicknames must not stay on the screen.
    const onFocus = () => void refresh(true)
    window.addEventListener('focus', onFocus)
    return () => {
      window.removeEventListener('focus', onFocus)
    }
  }, [refresh])

  function finish(text: string) {
    setNotice(text)
    title.current?.focus()
    void refresh()
  }

  return (
    <div className={styles.page}>
      <h1 ref={title} tabIndex={-1}>
        {t.classroom.toClassrooms}
      </h1>
      <p role="status">{notice}</p>
      {state.status === 'loading' && <p>{t.loading}</p>}
      {state.status === 'failed' && (
        <Message
          text={t.loadFailed}
          action={{ label: t.tryAgain, onClick: () => void refresh() }}
        />
      )}
      {state.status === 'loggedOut' && (
        <Message
          text={t.classroom.needsLogin}
          action={{ label: t.account.logIn, onClick: () => void navigate('/account') }}
        />
      )}
      {state.status === 'ready' && (
        <>
          {state.classrooms.length === 0 && <p>{t.classroom.none}</p>}
          {state.classrooms.map((classroom) => (
            <OneClassroom key={classroom.id} classroom={classroom} finish={finish} />
          ))}
          {creating && (
            <NameForm
              submit={t.classroom.create}
              save={(name) => attempt(() => addClassroom(name), t.classroom.created)}
              onDone={(text) => {
                setCreating(false)
                finish(text)
              }}
              onCancel={() => {
                setCreating(false)
                title.current?.focus()
              }}
            />
          )}
          {!creating && state.classrooms.length < MAX_CLASSROOMS && (
            <Button
              look={state.classrooms.length === 0 ? 'main' : 'quiet'}
              onClick={() => {
                setNotice('')
                setCreating(true)
              }}
            >
              {t.classroom.create}
            </Button>
          )}
          <Link to="/account" className={styles.link}>
            {t.classroom.toAccount}
          </Link>
        </>
      )}
    </div>
  )
}

/**
 * Changes something, and answers with what to tell the teacher. A parent, or the teacher in another
 * tab, can have removed it a moment ago, and then the text is `gone`. When the login has ended there
 * is nothing to say, because the list that is loaded afterwards shows it.
 */
async function attempt(send: () => Promise<unknown>, done: string, gone = done) {
  try {
    await send()
    return done
  } catch (error) {
    if (isLoggedOut(error)) return ''
    if (error instanceof ApiError && error.status === 404) return gone
    throw error
  }
}

interface ChangeButtonProps {
  label: string
  /** What it is about, for screen readers. */
  about: string
  text: string
  confirm: string
  change: () => Promise<string>
  finish: Finish
}

/** A button that asks first, and then says what happened. */
function ChangeButton({ label, about, text, confirm, change, finish }: ChangeButtonProps) {
  const result = useRef('')
  return (
    <ConfirmButton
      label={label}
      description={`${label}: ${about}`}
      text={text}
      confirm={confirm}
      onConfirm={async () => {
        result.current = await change()
      }}
      onDone={() => {
        finish(result.current)
      }}
    />
  )
}

function OneClassroom({ classroom, finish }: { classroom: Classroom; finish: Finish }) {
  const { t } = useLanguage()
  const { id, name, code, pupils } = classroom
  const [renaming, setRenaming] = useState(false)

  return (
    <section className={styles.card}>
      <h2>{name}</h2>
      <p className={styles.code}>
        {t.classroom.code}: <strong>{showCode(code)}</strong>
      </p>
      <p>{t.classroom.share}</p>
      {renaming ? (
        <NameForm
          name={name}
          submit={t.players.save}
          save={(next) =>
            attempt(() => renameClassroom(id, next), t.classroom.renamed, t.classroom.deleted)
          }
          onDone={(text) => {
            setRenaming(false)
            finish(text)
          }}
          onCancel={() => {
            setRenaming(false)
            finish('')
          }}
        />
      ) : (
        <div className={styles.buttons}>
          <Button
            look="quiet"
            aria-label={`${t.classroom.rename}: ${name}`}
            onClick={() => {
              setRenaming(true)
            }}
          >
            {t.classroom.rename}
          </Button>
          <ChangeButton
            label={t.classroom.newCode}
            about={name}
            text={t.classroom.newCodeText(name)}
            confirm={t.classroom.confirmNewCode}
            change={() =>
              attempt(() => changeCode(id), t.classroom.codeChanged, t.classroom.deleted)
            }
            finish={finish}
          />
          <ChangeButton
            label={t.classroom.delete}
            about={name}
            text={t.classroom.deleteText(name)}
            confirm={t.confirmDelete}
            change={() => attempt(() => removeClassroom(id), t.classroom.deleted)}
            finish={finish}
          />
        </div>
      )}
      <h3>{t.classroom.pupils}</h3>
      {pupils.length === 0 && <p>{t.classroom.noPupils}</p>}
      <ul className={styles.list}>
        {pupils.map((pupil) => (
          <PupilRow key={pupil.childId} classroom={id} pupil={pupil} finish={finish} />
        ))}
      </ul>
    </section>
  )
}

interface PupilRowProps {
  classroom: number
  pupil: Pupil
  finish: Finish
}

function PupilRow({ classroom, pupil, finish }: PupilRowProps) {
  const { t } = useLanguage()
  const { childId, nickname, animal, accepted } = pupil
  const [problem, setProblem] = useState<string>()

  async function answer(change: Promise<string>) {
    setProblem(undefined)
    try {
      finish(await change)
    } catch {
      setProblem(t.loadFailed)
    }
  }

  return (
    <li className={styles.row}>
      <AnimalPicture animal={animal} />
      <span>
        <strong>{nickname}</strong> {!accepted && t.classroom.wantsToJoin}
      </span>
      {accepted ? (
        <ChangeButton
          label={t.classroom.removePupil}
          about={nickname}
          text={t.classroom.removePupilText(nickname)}
          confirm={t.players.confirmRemove}
          change={() =>
            attempt(() => removePupil(classroom, childId), t.classroom.removedPupil(nickname))
          }
          finish={finish}
        />
      ) : (
        <>
          <Button
            aria-label={`${t.classroom.accept}: ${nickname}`}
            onClick={() =>
              void answer(
                attempt(
                  () => acceptPupil(classroom, childId),
                  t.classroom.accepted(nickname),
                  t.classroom.notAsking(nickname),
                ),
              )
            }
          >
            {t.classroom.accept}
          </Button>
          <Button
            look="quiet"
            aria-label={`${t.classroom.refuse}: ${nickname}`}
            onClick={() =>
              void answer(
                attempt(() => removePupil(classroom, childId), t.classroom.refused(nickname)),
              )
            }
          >
            {t.classroom.refuse}
          </Button>
        </>
      )}
      <Problem text={problem} />
    </li>
  )
}

interface NameFormProps {
  name?: string
  submit: string
  /** Answers with what to tell the teacher. */
  save: (name: string) => Promise<string>
  onDone: Finish
  onCancel: () => void
}

function NameForm({ name: before = '', submit, save, onDone, onCancel }: NameFormProps) {
  const { t } = useLanguage()
  const [name, setName] = useState(before)
  const [problem, setProblem] = useState<string>()
  const [sending, setSending] = useState(false)

  async function send(event: SyntheticEvent) {
    event.preventDefault()
    if (sending) return
    const trimmed = name.trim()
    if (trimmed === '' || Array.from(trimmed).length > MAX_NAME) {
      setProblem(t.classroom.nameRule)
      return
    }
    setSending(true)
    try {
      onDone(await save(trimmed))
    } catch {
      setProblem(t.loadFailed)
      setSending(false)
    }
  }

  return (
    <form className={styles.form} onSubmit={(event) => void send(event)} noValidate>
      <label className={form.field}>
        {t.classroom.name}
        <input
          autoFocus
          autoComplete="off"
          aria-describedby="name-rule"
          value={name}
          onChange={(event) => {
            setName(event.target.value)
          }}
        />
      </label>
      <p id="name-rule">{t.classroom.nameRule}</p>
      <Problem text={problem} />
      <div className={styles.buttons}>
        <Button type="submit" aria-disabled={sending}>
          {submit}
        </Button>
        <Button look="quiet" onClick={onCancel}>
          {t.cancel}
        </Button>
      </div>
    </form>
  )
}
