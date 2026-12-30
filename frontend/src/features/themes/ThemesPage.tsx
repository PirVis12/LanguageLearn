import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { getThemes, type Theme } from '../../shared/api'
import { Button } from '../../shared/Button'
import { useLanguage } from '../../shared/language'
import { Message } from '../../shared/Message'
import { saveTrack, type Track } from '../../shared/track'
import { useLoad } from '../../shared/useLoad'
import { useScreenSize } from '../../shared/useScreenSize'
import { DeleteProgress } from '../progress/DeleteProgress'
import { hasProgress, loadProgress } from '../progress/progress'
import { isOpen, nextLesson, STARS_TO_UNLOCK } from '../progress/unlock'
import { createLayout, wideMapHeight } from './map/layout'
import { LessonMap, type Stop } from './map/LessonMap'
import styles from './ThemesPage.module.css'

export function ThemesPage({ track }: { track: Track }) {
  const { t } = useLanguage()
  const themes = useLoad(getThemes)

  useEffect(() => {
    saveTrack(track)
  }, [track])

  if (themes.status === 'loading') return <Message text={t.loading} />
  if (themes.status === 'failed') {
    return <Message text={t.loadFailed} action={{ label: t.tryAgain, onClick: themes.retry }} />
  }
  if (themes.data.length === 0) return <Message text={t.noThemes} />
  return <Home key={track} track={track} themes={themes.data} />
}

type Notice = { type: 'locked'; before: Stop } | { type: 'deleted' }

function Home({ track, themes }: { track: Track; themes: Theme[] }) {
  const { language, t } = useLanguage()
  const navigate = useNavigate()
  const title = useRef<HTMLHeadingElement>(null)
  const screen = useScreenSize()
  const mapHeight = wideMapHeight(screen.width, screen.height)
  const [progress, setProgress] = useState(() => loadProgress(track))
  const [notice, setNotice] = useState<Notice>()

  const lessonIds = themes.flatMap((theme) => theme.lessons.map((lesson) => lesson.id))
  const next = nextLesson(lessonIds, progress)
  const from = lessonBefore(useLocation().state, lessonIds)
  const [selected, setSelected] = useState(from ?? next)

  const layout = useMemo(
    () =>
      createLayout(
        themes.map((theme) => theme.lessons.length),
        screen.width,
        mapHeight,
      ),
    [themes, screen.width, mapHeight],
  )
  const stops: Stop[] = themes.flatMap((theme) =>
    theme.lessons.map((lesson, index) => ({
      ...lesson,
      theme,
      number: index + 1,
      stars: progress[lesson.id]?.stars ?? 0,
      open: isOpen(lessonIds, lesson.id, progress),
    })),
  )
  const here = stops.find((stop) => stop.id === selected)

  // After a lesson the elephant starts there, and walks on when the child has seen the stars.
  useEffect(() => {
    if (from === undefined) return
    const timer = setTimeout(() => {
      setSelected((current) => (current === from ? next : current))
    }, 700)
    return () => {
      clearTimeout(timer)
    }
  }, [from, next])

  function start(id: string) {
    void navigate(`/${track}/lessons/${id}`)
  }

  function pick(stop: Stop) {
    const before = stops[stops.indexOf(stop) - 1]
    if (!stop.open && before) {
      setNotice({ type: 'locked', before })
    } else if (stop.id === selected) {
      start(stop.id)
    } else {
      setNotice(undefined)
      setSelected(stop.id)
    }
  }

  function showDeleted() {
    setProgress(loadProgress(track))
    setSelected(lessonIds[0] ?? '')
    setNotice({ type: 'deleted' })
    // The button that had focus disappears together with the stars.
    title.current?.focus()
  }

  return (
    <>
      <h1 ref={title} tabIndex={-1} className={styles.title}>
        {t.maps[track].title}
      </h1>
      <LessonMap track={track} layout={layout} stops={stops} selected={selected} onPick={pick} />
      <div className={styles.startBar}>
        <p role="status">
          {notice?.type === 'deleted' && t.progressDeleted}
          {notice?.type === 'locked' &&
            t.lockedText(STARS_TO_UNLOCK, notice.before.theme.name[language], notice.before.number)}
          {!notice && here && (
            <>
              <strong>{here.theme.name[language]}</strong> {t.lesson(here.number)}
            </>
          )}
        </p>
        {notice?.type === 'locked' ? (
          <Button
            onClick={() => {
              setNotice(undefined)
            }}
          >
            {t.ok}
          </Button>
        ) : (
          <Button
            onClick={() => {
              start(selected)
            }}
          >
            {t.start}
          </Button>
        )}
      </div>
      <div className={styles.footer}>
        <Link to="/credits" className={styles.credits}>
          {t.credits}
        </Link>
        {hasProgress() && <DeleteProgress onDeleted={showDeleted} />}
      </div>
    </>
  )
}

/** The lesson the child came from, which LessonPage leaves in the history entry. */
function lessonBefore(state: unknown, lessonIds: string[]) {
  const from =
    typeof state === 'object' && state !== null && 'from' in state ? state.from : undefined
  return lessonIds.find((id) => id === from)
}
