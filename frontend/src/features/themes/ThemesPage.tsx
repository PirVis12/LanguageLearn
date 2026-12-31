import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { getThemes, type Theme } from '../../shared/api'
import { Button } from '../../shared/Button'
import { useLanguage } from '../../shared/language'
import { Message } from '../../shared/Message'
import { useMovement } from '../../shared/movement'
import { MovementButton } from '../../shared/MovementButton'
import { saveTrack, type Track } from '../../shared/track'
import { useLoad } from '../../shared/useLoad'
import { useScreenSize } from '../../shared/useScreenSize'
import { DeleteProgress } from '../progress/DeleteProgress'
import { PlayerButton } from '../players/PlayerButton'
import { usePlayers } from '../players/players'
import { onSync } from '../progress/childCopy'
import { usePlay } from '../progress/play'
import { hasProgress } from '../progress/progress'
import type { Progress } from '../progress/results'
import { SavingLater } from '../progress/SavingLater'
import { isOpen, nextLesson, STARS_TO_UNLOCK } from '../progress/unlock'
import { createLayout, PREVIEW_BAR, wideMapHeight } from './map/layout'
import { LessonMap, type Stop } from './map/LessonMap'
import styles from './ThemesPage.module.css'
import { wantsLessMotion } from '../../shared/motion'

export function ThemesPage({ track }: { track: Track }) {
  const { t } = useLanguage()
  const themes = useLoad(getThemes)
  const { looking } = usePlay()

  useEffect(() => {
    // The map a teacher looked at is not the one a child used last.
    if (!looking) saveTrack(track)
  }, [track, looking])

  if (themes.status === 'loading') return <Message text={t.loading} />
  if (themes.status === 'failed') {
    return <Message text={t.loadFailed} action={{ label: t.tryAgain, onClick: themes.retry }} />
  }
  if (themes.data.length === 0) return <Message text={t.noThemes} />
  return <Home key={track} track={track} themes={themes.data} />
}

type Notice = { type: 'locked'; id: string; before: Stop } | { type: 'deleted' }

function Home({ track, themes }: { track: Track; themes: Theme[] }) {
  const { language, t } = useLanguage()
  const navigate = useNavigate()
  const { player } = usePlayers()
  const { looking, mapPath, load } = usePlay()
  const title = useRef<HTMLHeadingElement>(null)
  const screen = useScreenSize()
  const mapHeight = wideMapHeight(screen.width, screen.height, looking ? PREVIEW_BAR : 0)
  const [progress, setProgress] = useState(() => load(track))
  const [notice, setNotice] = useState<Notice>()

  const lessonIds = themes.flatMap((theme) => theme.lessons.map((lesson) => lesson.id))
  const next = nextLesson(lessonIds, progress)
  const location = useLocation()
  const { pathname } = location
  const state: unknown = location.state
  // Only the first time, so that a lesson does not open again when the page is loaded again.
  const [{ from, opened, onward }] = useState(() => arrival(state, lessonIds, progress, looking))
  const [opening, setOpening] = useState(opened)
  const target = opened ?? onward ?? next
  const [selected, setSelected] = useState(from ?? next)
  const [moving, toggleMovement] = useMovement()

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
      open: looking || isOpen(lessonIds, lesson.id, progress),
    })),
  )
  // The new lesson can be started at once, although the elephant waits until the padlock has opened.
  const chosen = selected === from && opening !== undefined ? opening : selected
  const here = stops.find((stop) => stop.id === chosen)

  // The account can have stars from another browser, which arrive after the map is shown.
  useEffect(
    () =>
      onSync(() => {
        setProgress(load(track))
      }),
    [track, load],
  )

  // After "Who is playing?", or the link a teacher came from, what had focus is gone.
  useEffect(() => {
    if ((player || looking) && document.activeElement === document.body) {
      title.current?.focus({ preventScroll: true })
    }
  }, [player, looking])

  useEffect(() => {
    if (state !== null) void navigate(pathname, { replace: true, state: null })
  }, [state, pathname, navigate])

  // After a lesson the elephant starts there, and walks on when the child has seen the stars, and
  // the padlock on the next lesson has opened.
  useEffect(() => {
    if (from === undefined) return
    const calm = wantsLessMotion()
    const timer = setTimeout(
      () => {
        setSelected((current) => (current === from ? target : current))
      },
      opened && !calm ? 2400 : 700,
    )
    return () => {
      clearTimeout(timer)
    }
  }, [from, opened, target])

  function start(id: string) {
    void navigate(`${mapPath(track)}/lessons/${id}`)
  }

  function pick(stop: Stop) {
    const before = stops[stops.indexOf(stop) - 1]
    if (!stop.open && before) {
      setNotice({ type: 'locked', id: stop.id, before })
    } else if (stop.id === selected) {
      start(stop.id)
    } else {
      setNotice(undefined)
      setSelected(stop.id)
      if (stop.id !== opening) setOpening(undefined)
    }
  }

  function showDeleted() {
    setProgress(load(track))
    setSelected(lessonIds[0] ?? '')
    setOpening(undefined)
    setNotice({ type: 'deleted' })
    // The button that had focus disappears together with the stars.
    title.current?.focus()
  }

  return (
    <>
      <h1 ref={title} tabIndex={-1} className={styles.title}>
        {t.maps[track].title}
      </h1>
      <LessonMap
        track={track}
        layout={layout}
        stops={stops}
        selected={selected}
        opening={opening}
        refused={notice?.type === 'locked' ? notice.id : undefined}
        moving={moving}
        onPick={pick}
      />
      <div className={styles.startBar}>
        <div className={styles.player}>{!looking && <PlayerButton />}</div>
        <p role="status">
          {notice?.type === 'deleted' && t.progressDeleted}
          {notice?.type === 'locked' &&
            t.lockedText(STARS_TO_UNLOCK, notice.before.theme.name[language], notice.before.number)}
          {!notice && here && (
            <>
              <strong>{here.theme.name[language]}</strong> {t.lesson(here.number)}{' '}
              {here.id === opening && <em>{t.newLesson}</em>}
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
              start(chosen)
            }}
          >
            {t.start}
          </Button>
        )}
        {notice?.type !== 'locked' && (
          <div className={styles.movement}>
            <MovementButton moving={moving} onToggle={toggleMovement} />
          </div>
        )}
      </div>
      <SavingLater className={styles.saving} />
      {/* A teacher who looks has only one way out, in the bar at the top. */}
      {!looking && (
        <div className={styles.footer}>
          <Link to="/credits" className={styles.credits}>
            {t.credits}
          </Link>
          <Link to="/account" className={styles.credits}>
            {t.account.title}
          </Link>
          {hasProgress() && <DeleteProgress nickname={player?.nickname} onDeleted={showDeleted} />}
        </div>
      )}
    </>
  )
}

/** What LessonPage left in the history entry: the lesson the child came from, and if it was enough. */
function arrival(
  state: unknown,
  lessonIds: string[],
  progress: Progress,
  looking: boolean,
): {
  from?: string | undefined
  opened?: string | undefined
  /** Where the elephant goes for a teacher, who has no stars that say it. */
  onward?: string | undefined
} {
  if (typeof state !== 'object' || state === null || !('from' in state)) return {}
  const from = lessonIds.find((id) => id === state.from)
  if (from === undefined) return {}
  const after = lessonIds[lessonIds.indexOf(from) + 1]
  const enough = 'opened' in state && state.opened === true
  if (looking) return { from, onward: enough ? (after ?? from) : from }
  if (!enough) return { from }
  // A lesson that already has stars was open before.
  const isNew = after !== undefined && !progress[after] && isOpen(lessonIds, after, progress)
  return { from, opened: isNew ? after : undefined }
}
