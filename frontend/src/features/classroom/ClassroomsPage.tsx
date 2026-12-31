import { useRef, useState, type SyntheticEvent } from 'react'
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
import { focusOnMount } from '../../shared/focusOnMount'
import form from '../../shared/form.module.css'
import { useLanguage } from '../../shared/language'
import { Message } from '../../shared/Message'
import { Problem } from '../../shared/Problem'
import { useLoad } from '../../shared/useLoad'
import { AnimalPicture } from '../players/AnimalPicture'
import styles from './classroom.module.css'
import { showCode } from './code'

const MAX_NAME = 40
/** The same as in ClassroomService. */
const MAX_CLASSROOMS = 10

/** For teachers, which means any account that creates a classroom. */
export function ClassroomsPage() {
  const { t } = useLanguage()
  const navigate = useNavigate()
  const classrooms = useLoad(getClassrooms)

  if (classrooms.status === 'loading') return <Message text={t.loading} />
  if (classrooms.status === 'failed') {
    const { error, retry } = classrooms
    if (!(error instanceof ApiError && error.status === 401)) {
      return <Message text={t.loadFailed} action={{ label: t.tryAgain, onClick: retry }} />
    }
    return (
      <div className={styles.page}>
        <h1 ref={focusOnMount} tabIndex={-1}>
          {t.classroom.toClassrooms}
        </h1>
        <Message
          text={t.classroom.needsLogin}
          action={{ label: t.account.logIn, onClick: () => void navigate('/account') }}
        />
      </div>
    )
  }
  return <Classrooms initial={classrooms.data} />
}

function Classrooms({ initial }: { initial: Classroom[] }) {
  const { t } = useLanguage()
  const [classrooms, setClassrooms] = useState(initial)
  const [creating, setCreating] = useState(false)
  const [notice, setNotice] = useState('')
  const title = useRef<HTMLHeadingElement | null>(null)

  /** Gets the list again, since a parent can have changed it too. */
  async function refresh() {
    setClassrooms(await getClassrooms())
  }

  return (
    <div className={styles.page}>
      <h1
        ref={(heading) => {
          if (title.current === null) focusOnMount(heading)
          title.current = heading
        }}
        tabIndex={-1}
      >
        {t.classroom.toClassrooms}
      </h1>
      <p role="status">{notice}</p>
      {classrooms.length === 0 && <p>{t.classroom.none}</p>}
      {classrooms.map((classroom) => (
        <OneClassroom
          key={classroom.id}
          classroom={classroom}
          refresh={refresh}
          onDone={(text) => {
            setNotice(text)
            title.current?.focus()
          }}
        />
      ))}
      {creating && (
        <NameForm
          submit={t.classroom.create}
          save={async (name) => {
            await addClassroom(name)
            await refresh()
          }}
          onDone={() => {
            setCreating(false)
            setNotice(t.classroom.created)
            title.current?.focus()
          }}
          onCancel={() => {
            setCreating(false)
            title.current?.focus()
          }}
        />
      )}
      {!creating && classrooms.length < MAX_CLASSROOMS && (
        <Button
          look={classrooms.length === 0 ? 'main' : 'quiet'}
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
    </div>
  )
}

interface OneClassroomProps {
  classroom: Classroom
  refresh: () => Promise<void>
  /** Says what happened, and moves focus, because what had it is gone. */
  onDone: (text: string) => void
}

function OneClassroom({ classroom, refresh, onDone }: OneClassroomProps) {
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
          save={async (next) => {
            await renameClassroom(id, next)
            await refresh()
          }}
          onDone={() => {
            setRenaming(false)
            onDone(t.classroom.renamed)
          }}
          onCancel={() => {
            setRenaming(false)
            onDone('')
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
          <ConfirmButton
            label={t.classroom.newCode}
            description={`${t.classroom.newCode}: ${name}`}
            text={t.classroom.newCodeText(name)}
            confirm={t.classroom.confirmNewCode}
            onConfirm={async () => {
              await changeCode(id)
              await refresh()
            }}
            onDone={() => {
              onDone(t.classroom.codeChanged)
            }}
          />
          <ConfirmButton
            label={t.classroom.delete}
            description={`${t.classroom.delete}: ${name}`}
            text={t.classroom.deleteText(name)}
            confirm={t.confirmDelete}
            onConfirm={async () => {
              await removeClassroom(id)
            }}
            onDone={() => {
              onDone(t.classroom.deleted)
              void refresh()
            }}
          />
        </div>
      )}
      <h3>{t.classroom.pupils}</h3>
      {pupils.length === 0 && <p>{t.classroom.noPupils}</p>}
      <ul className={styles.list}>
        {pupils.map((pupil) => (
          <PupilRow
            key={pupil.childId}
            classroom={id}
            pupil={pupil}
            refresh={refresh}
            onDone={onDone}
          />
        ))}
      </ul>
    </section>
  )
}

interface PupilRowProps extends Omit<OneClassroomProps, 'classroom'> {
  classroom: number
  pupil: Pupil
}

function PupilRow({ classroom, pupil, refresh, onDone }: PupilRowProps) {
  const { t } = useLanguage()
  const { childId, nickname, animal, accepted } = pupil
  const [problem, setProblem] = useState<string>()

  /** The parent can have taken the child out a moment ago. Then there is nothing left to do. */
  async function answer(send: () => Promise<unknown>, text: string) {
    setProblem(undefined)
    try {
      await send().catch(ignoreGone)
      await refresh()
      onDone(text)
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
        <ConfirmButton
          label={t.classroom.removePupil}
          description={`${t.classroom.removePupil}: ${nickname}`}
          text={t.classroom.removePupilText(nickname)}
          confirm={t.players.confirmRemove}
          onConfirm={async () => {
            await removePupil(classroom, childId).catch(ignoreGone)
          }}
          onDone={() => {
            onDone(t.classroom.removedPupil(nickname))
            void refresh()
          }}
        />
      ) : (
        <>
          <Button
            aria-label={`${t.classroom.accept}: ${nickname}`}
            onClick={() =>
              void answer(() => acceptPupil(classroom, childId), t.classroom.accepted(nickname))
            }
          >
            {t.classroom.accept}
          </Button>
          <Button
            look="quiet"
            aria-label={`${t.classroom.refuse}: ${nickname}`}
            onClick={() =>
              void answer(() => removePupil(classroom, childId), t.classroom.refused(nickname))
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

function ignoreGone(error: unknown) {
  if (!(error instanceof ApiError && error.status === 404)) throw error
}

interface NameFormProps {
  name?: string
  submit: string
  save: (name: string) => Promise<void>
  onDone: () => void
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
      await save(trimmed)
      onDone()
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
