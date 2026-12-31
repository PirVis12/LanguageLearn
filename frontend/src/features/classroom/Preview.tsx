import { Link, Outlet, useNavigate } from 'react-router'
import { getClassrooms } from '../../shared/api'
import { useLanguage } from '../../shared/language'
import { Message } from '../../shared/Message'
import { lookingOnly, PlayContext } from '../progress/play'
import styles from './Preview.module.css'
import { useClassroomData } from './useClassroomData'

/** The maps and lessons as the pupils see them, for a teacher who only looks. */
export function Preview() {
  const { t } = useLanguage()
  const navigate = useNavigate()
  const { state, refresh } = useClassroomData(getClassrooms, 'keep')

  if (state.status === 'ready' && state.data.length > 0) {
    return (
      <PlayContext value={lookingOnly}>
        <aside className={styles.bar} aria-label={t.classroom.preview.title}>
          <p>{t.classroom.preview.looking}</p>
          <Link
            to="/classrooms"
            aria-label={`${t.classroom.preview.back}: ${t.classroom.toClassrooms}`}
          >
            {t.classroom.preview.back}
          </Link>
        </aside>
        <Outlet />
      </PlayContext>
    )
  }
  return (
    <main>
      {state.status === 'loading' ? (
        <Message text={t.loading} />
      ) : state.status === 'loggedOut' ? (
        <Message
          text={t.classroom.needsLogin}
          action={{ label: t.account.logIn, onClick: () => void navigate('/account') }}
        />
      ) : state.status === 'ready' ? (
        <Message
          text={t.classroom.none}
          action={{
            label: t.classroom.toClassrooms,
            onClick: () => void navigate('/classrooms'),
          }}
        />
      ) : (
        <Message
          text={t.loadFailed}
          action={{ label: t.tryAgain, onClick: () => void refresh() }}
        />
      )}
    </main>
  )
}
