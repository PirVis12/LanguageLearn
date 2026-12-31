import { useEffect, useRef, useState, type SyntheticEvent } from 'react'
import { Link } from 'react-router'
import {
  ApiError,
  askToJoin,
  findClassroom,
  getMemberships,
  leaveClassroom,
  type Child,
  type Membership,
} from '../../shared/api'
import { Button } from '../../shared/Button'
import { ConfirmButton } from '../../shared/ConfirmButton'
import form from '../../shared/form.module.css'
import { useLanguage } from '../../shared/language'
import { Message } from '../../shared/Message'
import { Problem } from '../../shared/Problem'
import type { Texts } from '../../shared/texts'
import { AnimalPicture } from '../players/AnimalPicture'
import { isLoggedOut } from '../account/password'
import { usePlayers } from '../players/players'
import styles from './classroom.module.css'

interface JoinClassroomProps {
  onChange: () => void
  onLoggedOut: () => void
}

/** Where a parent lets a child join the classroom of a teacher, and take the child out again. */
export function JoinClassroom({ onChange, onLoggedOut }: JoinClassroomProps) {
  const { t } = useLanguage()
  const { list } = usePlayers()
  const [memberships, setMemberships] = useState<Membership[]>()
  const [failed, setFailed] = useState(false)
  const [version, setVersion] = useState(0)
  const [joining, setJoining] = useState(false)
  const [notice, setNotice] = useState('')
  const title = useRef<HTMLHeadingElement>(null)
  const loggedOut = useRef(false)

  // Again when a child is changed or removed. What is shown stays until then.
  useEffect(() => {
    const controller = new AbortController()
    getMemberships(controller.signal).then(
      (found) => {
        if (controller.signal.aborted) return
        setMemberships(found)
        setFailed(false)
      },
      () => {
        if (!controller.signal.aborted) setFailed(true)
      },
    )
    return () => {
      controller.abort()
    }
  }, [list, version])

  /** What had focus is gone. */
  function done(text: string) {
    setJoining(false)
    setNotice(text)
    setVersion(version + 1)
    onChange()
    title.current?.focus()
  }

  const free = list.filter((child) => !memberships?.some((one) => one.childId === child.id))
  return (
    <section className={styles.section}>
      <h2 ref={title} tabIndex={-1}>
        {t.classroom.title}
      </h2>
      <p role="status">{notice}</p>
      {failed && (
        <Message
          text={t.loadFailed}
          action={{
            label: t.tryAgain,
            onClick: () => {
              setVersion(version + 1)
            },
          }}
        />
      )}
      {!failed && memberships === undefined && <p>{t.loading}</p>}
      {/* Also after an error, so that a form that is open is not taken away. */}
      {memberships !== undefined && (
        <>
          <ul className={styles.list}>
            {memberships.map(({ childId, classroom, teacher, accepted }) => {
              const nickname = list.find((child) => child.id === childId)?.nickname
              if (nickname === undefined) return null
              const describe = accepted ? t.classroom.member : t.classroom.waiting
              return (
                <li key={childId} className={styles.row}>
                  <span>{describe(nickname, classroom, teacher)}</span>
                  <ConfirmButton
                    label={t.classroom.leave}
                    description={`${t.classroom.leave}: ${nickname}`}
                    text={t.classroom.leaveText(nickname, classroom)}
                    confirm={t.classroom.confirmLeave}
                    onConfirm={async () => {
                      await leaveClassroom(childId).catch((error: unknown) => {
                        if (!isLoggedOut(error)) throw error
                        loggedOut.current = true
                      })
                    }}
                    onDone={() => {
                      if (loggedOut.current) onLoggedOut()
                      else done(t.classroom.left(nickname))
                    }}
                  />
                </li>
              )
            })}
          </ul>
          {free.length > 0 && !joining && (
            <>
              <p>{t.classroom.about}</p>
              <Button
                look="quiet"
                onClick={() => {
                  setNotice('')
                  setJoining(true)
                }}
              >
                {t.classroom.join}
              </Button>
            </>
          )}
          {joining && (
            <JoinForm
              children={free}
              onDone={(nickname) => {
                done(t.classroom.asked(nickname))
              }}
              onLoggedOut={onLoggedOut}
              onCancel={() => {
                setJoining(false)
                title.current?.focus()
              }}
            />
          )}
        </>
      )}
      <h3>{t.classroom.forTeachers}</h3>
      <p>{t.classroom.teachersAbout}</p>
      <Link to="/classrooms" className={styles.link}>
        {t.classroom.toClassrooms}
      </Link>
    </section>
  )
}

interface JoinFormProps {
  children: Child[]
  onDone: (nickname: string) => void
  onLoggedOut: () => void
  onCancel: () => void
}

/** First the code, and then what it belongs to, so that nobody joins the wrong classroom. */
function JoinForm({ children, onDone, onLoggedOut, onCancel }: JoinFormProps) {
  const { t } = useLanguage()
  const [code, setCode] = useState('')
  const [found, setFound] = useState<{ classroom: string; teacher: string }>()
  // The id, because the list is loaded again while the form is open.
  const [childId, setChildId] = useState(children.length === 1 ? children[0]?.id : undefined)
  const child = children.find((one) => one.id === childId)
  const [problem, setProblem] = useState<string>()
  const [sending, setSending] = useState(false)
  const question = useRef<HTMLParagraphElement>(null)

  useEffect(() => {
    if (found) question.current?.focus()
  }, [found])

  async function send(event: SyntheticEvent) {
    event.preventDefault()
    if (sending) return
    if (found && !child) {
      setProblem(t.classroom.chooseChild)
      return
    }
    setProblem(undefined)
    setSending(true)
    try {
      if (found && child) {
        await askToJoin(child.id, code)
        onDone(child.nickname)
        return
      }
      setFound(await findClassroom(code))
    } catch (error) {
      if (isLoggedOut(error)) {
        onLoggedOut()
        return
      }
      // The code can have been replaced since it was found.
      if (error instanceof ApiError && error.status === 404) setFound(undefined)
      setProblem(explain(error, t))
    }
    setSending(false)
  }

  return (
    <form className={styles.form} onSubmit={(event) => void send(event)} noValidate>
      {found ? (
        <>
          <p ref={question} tabIndex={-1}>
            <strong>{t.classroom.found(found.classroom, found.teacher)}</strong>
          </p>
          <p>{t.classroom.whatTeacherSees}</p>
          <fieldset>
            <legend>{t.classroom.who}</legend>
            {children.map((one) => (
              <label key={one.id} className={styles.choice}>
                <input
                  type="radio"
                  name="child"
                  checked={childId === one.id}
                  onChange={() => {
                    setChildId(one.id)
                  }}
                />
                <AnimalPicture animal={one.animal} />
                {one.nickname}
              </label>
            ))}
          </fieldset>
        </>
      ) : (
        <>
          <label className={form.field}>
            {t.classroom.code}
            <input
              autoFocus
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              aria-describedby="code-rule"
              value={code}
              onChange={(event) => {
                setCode(event.target.value)
              }}
            />
          </label>
          <p id="code-rule">{t.classroom.codeRule}</p>
        </>
      )}
      <Problem text={problem} />
      <div className={styles.buttons}>
        <Button type="submit" aria-disabled={sending}>
          {found ? t.classroom.ask : t.classroom.find}
        </Button>
        <Button look="quiet" onClick={onCancel}>
          {t.cancel}
        </Button>
      </div>
    </form>
  )
}

function explain(error: unknown, t: Texts) {
  if (!(error instanceof ApiError)) return t.loadFailed
  switch (error.status) {
    case 404:
      return t.classroom.unknownCode
    case 409:
      return t.classroom.alreadyIn
    case 429:
      return t.account.wait(Math.ceil((error.retryAfter ?? 60) / 60))
    default:
      return t.loadFailed
  }
}
