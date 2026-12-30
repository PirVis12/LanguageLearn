import { useRef, useState, type SyntheticEvent } from 'react'
import { addChild, ApiError, changeChild, removeChild, type Child } from '../../shared/api'
import { Button } from '../../shared/Button'
import { ConfirmButton } from '../../shared/ConfirmButton'
import form from '../../shared/form.module.css'
import { useLanguage } from '../../shared/language'
import { Message } from '../../shared/Message'
import { Problem } from '../../shared/Problem'
import { forgetChild } from '../progress/childCopy'
import { giveGuestStarsTo, hasGuestStars } from '../progress/progress'
import { AnimalPicture } from './AnimalPicture'
import { animalNames, type Animal } from './animals'
import styles from './Children.module.css'
import { usePlayers } from './players'

const MAX_NICKNAME = 20

/** Where the adult adds, changes and removes children. */
export function Children() {
  const { t } = useLanguage()
  const { status, list, refresh } = usePlayers()
  const [editing, setEditing] = useState<number | 'new'>()
  const [guestStars, setGuestStars] = useState(hasGuestStars)
  const [notice, setNotice] = useState('')
  const title = useRef<HTMLHeadingElement>(null)

  /** What had focus is gone. */
  async function done(text: string) {
    await refresh()
    setEditing(undefined)
    setNotice(text)
    title.current?.focus()
  }

  function cancel() {
    setEditing(undefined)
    title.current?.focus()
  }

  if (status === 'loading') return <Message text={t.loading} />
  if (status === 'failed') {
    return (
      <Message text={t.loadFailed} action={{ label: t.tryAgain, onClick: () => void refresh() }} />
    )
  }
  return (
    <section className={styles.children}>
      <h2 ref={title} tabIndex={-1}>
        {t.players.title}
      </h2>
      <p>{t.players.about}</p>
      <p role="status">{notice}</p>
      <ul>
        {list.map((child) => (
          <li key={child.id}>
            {editing === child.id ? (
              <ChildForm child={child} onDone={() => done(t.players.saved)} onCancel={cancel} />
            ) : (
              <div className={styles.child}>
                <AnimalPicture animal={child.animal} />
                <strong>{child.nickname}</strong>
                <Button
                  look="quiet"
                  aria-label={`${t.players.edit}: ${child.nickname}`}
                  onClick={() => {
                    setEditing(child.id)
                  }}
                >
                  {t.players.edit}
                </Button>
                <ConfirmButton
                  label={t.players.remove}
                  description={`${t.players.remove}: ${child.nickname}`}
                  text={t.players.removeText(child.nickname)}
                  confirm={t.players.confirmRemove}
                  onConfirm={async () => {
                    await removeChild(child.id)
                    await forgetChild(child.id)
                  }}
                  onDone={() => void done(t.players.removed)}
                />
              </div>
            )}
          </li>
        ))}
      </ul>
      {editing === 'new' && <ChildForm onDone={() => done(t.players.saved)} onCancel={cancel} />}
      {editing === undefined && list.length < animalNames.length && (
        <Button
          look={list.length === 0 ? 'main' : 'quiet'}
          onClick={() => {
            setNotice('')
            setEditing('new')
          }}
        >
          {t.players.add}
        </Button>
      )}
      {guestStars && list.length > 0 && (
        <div className={styles.move}>
          <h3>{t.players.moveTitle}</h3>
          <p>{t.players.moveText}</p>
          {list.map((child) => (
            <Button
              key={child.id}
              look="quiet"
              onClick={() => {
                void giveGuestStarsTo(child.id)
                setGuestStars(false)
                setNotice(t.players.moved(child.nickname))
                title.current?.focus()
              }}
            >
              {child.nickname}
            </Button>
          ))}
        </div>
      )}
    </section>
  )
}

interface ChildFormProps {
  child?: Child
  onDone: () => Promise<void>
  onCancel: () => void
}

function ChildForm({ child, onDone, onCancel }: ChildFormProps) {
  const { t } = useLanguage()
  const { list } = usePlayers()
  const taken = new Set(list.filter((other) => other !== child).map((other) => other.animal))
  const [nickname, setNickname] = useState(child?.nickname ?? '')
  const [animal, setAnimal] = useState<string | undefined>(child?.animal)
  const [problem, setProblem] = useState<string>()
  const [sending, setSending] = useState(false)

  async function save(event: SyntheticEvent) {
    event.preventDefault()
    if (sending) return
    const name = nickname.trim()
    if (name === '' || Array.from(name).length > MAX_NICKNAME) {
      setProblem(t.players.nicknameRule)
      return
    }
    if (animal === undefined) {
      setProblem(t.players.chooseAnimal)
      return
    }
    setSending(true)
    try {
      if (child) await changeChild({ id: child.id, nickname: name, animal })
      else await addChild(name, animal)
      await onDone()
    } catch (error) {
      const isTaken = error instanceof ApiError && error.status === 409
      setProblem(isTaken ? t.players.animalTaken : t.loadFailed)
      setSending(false)
    }
  }

  return (
    <form className={styles.form} onSubmit={(event) => void save(event)} noValidate>
      <label className={form.field}>
        {t.players.nickname}
        <input
          autoFocus
          autoComplete="off"
          aria-describedby="nickname-rule"
          value={nickname}
          onChange={(event) => {
            setNickname(event.target.value)
          }}
        />
      </label>
      <p id="nickname-rule">{t.players.nicknameRule}</p>
      <fieldset>
        <legend>{t.players.animal}</legend>
        {animalNames.map((name: Animal) => (
          <label key={name} className={styles.animal}>
            <input
              type="radio"
              name="animal"
              checked={animal === name}
              disabled={taken.has(name)}
              onChange={() => {
                setAnimal(name)
              }}
            />
            <AnimalPicture animal={name} />
            {t.players.animals[name]}
          </label>
        ))}
      </fieldset>
      <Problem text={problem} />
      <div className={styles.buttons}>
        <Button type="submit" aria-disabled={sending}>
          {t.players.save}
        </Button>
        <Button look="quiet" onClick={onCancel}>
          {t.cancel}
        </Button>
      </div>
    </form>
  )
}
