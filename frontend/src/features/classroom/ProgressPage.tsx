import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import {
  getClassrooms,
  getPupilResults,
  getThemes,
  type Classroom,
  type Pupil,
  type PupilResult,
  type Theme,
} from '../../shared/api'
import { useLanguage } from '../../shared/language'
import { Message } from '../../shared/Message'
import { Stars } from '../../shared/Stars'
import { tracks, type Track } from '../../shared/track'
import { AnimalPicture } from '../players/AnimalPicture'
import { STARS_TO_UNLOCK } from '../progress/unlock'
import styles from './classroom.module.css'
import { summarize } from './levels'
import { useClassroomData } from './useClassroomData'

interface Data {
  /** Undefined if the teacher has no such classroom. */
  classroom: Classroom | undefined
  results: PupilResult[]
  themes: Theme[]
}

async function load(id: string | undefined): Promise<Data> {
  const classroom = (await getClassrooms()).find((one) => String(one.id) === id)
  if (!classroom) return { classroom, results: [], themes: [] }
  const [results, themes] = await Promise.all([getPupilResults(classroom.id), getThemes()])
  return { classroom, results, themes }
}

/** How the pupils in one classroom are doing. */
export function ProgressPage() {
  const { t } = useLanguage()
  const navigate = useNavigate()
  const { classroom: id } = useParams()
  const { state, refresh } = useClassroomData(useCallback(() => load(id), [id]))
  const title = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    title.current?.focus()
  }, [])

  const classroom = state.status === 'ready' ? state.data.classroom : undefined
  const gone = state.status === 'gone' || (state.status === 'ready' && !classroom)
  return (
    <div className={styles.page}>
      <h1 ref={title} tabIndex={-1}>
        {t.classroom.progress.title}
      </h1>
      {state.status === 'loading' && <p role="status">{t.loading}</p>}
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
      {gone && <p role="status">{t.classroom.progress.gone}</p>}
      {state.status === 'ready' && classroom && (
        <ClassProgress
          classroom={classroom}
          results={state.data.results}
          themes={state.data.themes}
        />
      )}
      {state.status !== 'loggedOut' && (
        <Link to="/classrooms" className={styles.link}>
          {t.classroom.toClassrooms}
        </Link>
      )}
    </div>
  )
}

function ClassProgress({
  classroom,
  results,
  themes,
}: {
  classroom: Classroom
  results: PupilResult[]
  themes: Theme[]
}) {
  const { language, t } = useLanguage()
  const [track, setTrack] = useState<Track>('read')

  const pupils = classroom.pupils.filter((pupil) => pupil.accepted)
  const levels = themes.flatMap((theme) =>
    theme.lessons.map(({ id }, index) => ({
      id,
      name: `${theme.name[language]}, ${t.lesson(index + 1)}`,
    })),
  )
  const starsOf = (pupil: Pupil, level: string) =>
    results.find(
      (one) => one.childId === pupil.childId && one.track === track && one.lessonId === level,
    )?.stars ?? 0

  return (
    <>
      <p className={styles.name}>{classroom.name}</p>
      {pupils.length === 0 ? (
        <p>{t.classroom.progress.nobody}</p>
      ) : (
        <>
          <div role="group" aria-label={t.classroom.progress.chooseMap} className={styles.maps}>
            {tracks.map((one) => (
              <button
                key={one}
                type="button"
                aria-pressed={one === track}
                onClick={() => {
                  setTrack(one)
                }}
              >
                {t.maps[one].name}
              </button>
            ))}
          </div>
          <section className={styles.card}>
            <h2>{t.classroom.progress.levels}</h2>
            <p>{t.classroom.progress.explain(STARS_TO_UNLOCK)}</p>
            <ul className={styles.list}>
              {levels.map(({ id, name }) => {
                const summary = summarize(pupils.map((pupil) => starsOf(pupil, id)))
                return (
                  <li key={id} className={styles.level}>
                    <strong>{name}</strong>
                    {summary.hard && (
                      <strong className={styles.hard}>{t.classroom.progress.hard}</strong>
                    )}
                    <span>
                      {t.classroom.progress.summary(
                        summary.done,
                        summary.struggling,
                        summary.notDone,
                      )}
                    </span>
                  </li>
                )
              })}
            </ul>
          </section>
          <section className={styles.card}>
            <h2>{t.classroom.pupils}</h2>
            {pupils.map((pupil) => {
              const earned = levels.reduce((sum, { id }) => sum + starsOf(pupil, id), 0)
              return (
                <details key={pupil.childId} className={styles.pupil}>
                  <summary>
                    <AnimalPicture animal={pupil.animal} />
                    <span>
                      <strong>{pupil.nickname}</strong>{' '}
                      {t.classroom.progress.total(earned, levels.length * 3)}
                    </span>
                  </summary>
                  <ul className={styles.list}>
                    {levels.map(({ id, name }) => {
                      const stars = starsOf(pupil, id)
                      return (
                        <li key={id} className={styles.row}>
                          <span>{name}</span>
                          {stars > 0 ? <Stars count={stars} /> : t.classroom.progress.notDone}
                        </li>
                      )
                    })}
                  </ul>
                </details>
              )
            })}
          </section>
        </>
      )}
    </>
  )
}
