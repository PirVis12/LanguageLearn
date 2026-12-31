import { useEffect, useState } from 'react'
import { getAccountData, type AccountData } from '../../shared/api'
import { useLanguage } from '../../shared/language'
import { Message } from '../../shared/Message'
import { showCode } from '../classroom/code'
import { usePlayers } from '../players/players'
import { onSync } from '../progress/childCopy'
import styles from './AccountPage.module.css'

/** Shows everything that is stored, in simple words. The username is at the top of the page. */
export function StoredData({ changes }: { changes: number }) {
  const { t, language } = useLanguage()
  const { list } = usePlayers()
  const [version, setVersion] = useState(0)
  const [data, setData] = useState<AccountData>()
  const [failed, setFailed] = useState(false)

  /** The same words as where the parent takes the child out again. */
  function describeClassroom(
    nickname: string,
    { name, teacher, accepted }: NonNullable<AccountData['children'][number]['classroom']>,
  ) {
    return (accepted ? t.classroom.member : t.classroom.waiting)(nickname, name, teacher)
  }

  function loadAgain() {
    setVersion((n) => n + 1)
  }

  useEffect(() => onSync(loadAgain), [])

  // Again when a child, a classroom or the password is changed, or stars have been sent. What is shown stays until then.
  useEffect(() => {
    const controller = new AbortController()
    getAccountData(controller.signal).then(
      (found) => {
        if (controller.signal.aborted) return
        setData(found)
        setFailed(false)
      },
      () => {
        if (!controller.signal.aborted) setFailed(true)
      },
    )
    return () => {
      controller.abort()
    }
  }, [list, version, changes])

  return (
    <section className={styles.section}>
      <h2>{t.account.stored.title}</h2>
      {failed && <Message text={t.loadFailed} action={{ label: t.tryAgain, onClick: loadAgain }} />}
      {!failed && data === undefined && <p>{t.loading}</p>}
      {!failed && data !== undefined && (
        <ul>
          <li>
            {t.account.stored.account(
              new Date(data.createdAt).toLocaleDateString(language === 'nb' ? 'nb-NO' : 'en-GB', {
                dateStyle: 'long',
              }),
            )}
          </li>
          <li>{t.account.stored.password}</li>
          <li>{t.account.stored.logins(data.logins.length)}</li>
          {data.children.map((child) => (
            <li key={child.animal}>
              {t.account.stored.child(
                child.nickname,
                t.players.animals[child.animal as keyof typeof t.players.animals],
                child.results.reduce((sum, result) => sum + result.stars, 0),
              )}
              {child.classroom && ` ${describeClassroom(child.nickname, child.classroom)}`}
            </li>
          ))}
          {data.classrooms.map((room) => (
            <li key={room.code}>
              {t.account.stored.classroom(room.name, showCode(room.code), room.pupils)}
            </li>
          ))}
        </ul>
      )}
      <p>{t.account.stored.where}</p>
    </section>
  )
}
