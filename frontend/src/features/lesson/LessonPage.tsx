import { useReducer, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import { ApiError, getLesson, type Lesson } from '../../shared/api'
import { useLanguage } from '../../shared/language'
import { Message } from '../../shared/Message'
import type { Track } from '../../shared/track'
import { useLoad } from '../../shared/useLoad'
import { usePlay } from '../progress/play'
import { STARS_TO_UNLOCK } from '../progress/unlock'
import { DoneStep } from './DoneStep'
import styles from './LessonPage.module.css'
import { lessonPlans } from './lessonPlan'
import { slideAway } from './slideAway'
import { WorldContext, worldFor } from './world/world'
import { Scene } from './world/Scene'
import { nextStep, startLesson, starsFor, type LessonState } from './lessonSteps'

export function LessonPage({ track }: { track: Track }) {
  const { lessonId = '' } = useParams()
  return <LoadedLesson key={`${track} ${lessonId}`} track={track} lessonId={lessonId} />
}

interface LessonProps {
  track: Track
  lessonId: string
}

function LoadedLesson({ track, lessonId }: LessonProps) {
  const { t } = useLanguage()
  const navigate = useNavigate()
  const { mapPath } = usePlay()
  const toMap = () => void navigate(mapPath(track))
  const lesson = useLoad((signal) => getLesson(lessonId, signal))

  if (lesson.status === 'loading') return <Message text={t.loading} />
  if (lesson.status === 'failed') {
    return lesson.error instanceof ApiError && lesson.error.status === 404 ? (
      <Message text={t.lessonNotFound} action={{ label: t.toMap, onClick: toMap }} />
    ) : (
      <Message
        text={t.loadFailed}
        action={{ label: t.tryAgain, onClick: lesson.retry }}
        otherAction={{ label: t.toMap, onClick: toMap }}
      />
    )
  }
  return (
    <WorldContext value={worldFor(lesson.data.themeId)}>
      <RunningLesson track={track} lessonId={lessonId} lesson={lesson.data} />
    </WorldContext>
  )
}

type Action =
  { type: 'next'; wasRight: boolean } | { type: 'restart'; lesson: Lesson; track: Track }

function reduce(state: LessonState, action: Action): LessonState {
  return action.type === 'next'
    ? nextStep(state, action.wasRight)
    : startLesson(action.lesson, lessonPlans[action.track])
}

function RunningLesson({ track, lessonId, lesson }: LessonProps & { lesson: Lesson }) {
  const { t } = useLanguage()
  const navigate = useNavigate()
  const { mapPath, load, save } = usePlay()
  const [state, dispatch] = useReducer(reduce, lesson, (initial) =>
    startLesson(initial, lessonPlans[track]),
  )
  const step = state.steps[state.index]
  const [opened, setOpened] = useState(false)
  const screen = useRef<HTMLDivElement>(null)

  function next(wasRight: boolean) {
    const after = nextStep(state, wasRight)
    if (after.index === after.steps.length) {
      const stars = starsFor(after.mistakes)
      const before = load(track)[lessonId]?.stars ?? 0
      if (before < STARS_TO_UNLOCK && stars >= STARS_TO_UNLOCK) setOpened(true)
      save(track, lessonId, stars)
    }
    slideAway(screen.current)
    dispatch({ type: 'next', wasRight })
  }

  // The map starts from here. The elephant walks on, and opens the next lesson if this was enough.
  const toMap = () => void navigate(mapPath(track), { state: { from: lessonId, opened } })

  if (!step) {
    const stars = starsFor(state.mistakes)
    return (
      <DoneStep
        canGoOn={Math.max(stars, load(track)[lessonId]?.stars ?? 0) >= STARS_TO_UNLOCK}
        stars={stars}
        wordCount={lesson.words.length}
        onAgain={() => {
          dispatch({ type: 'restart', lesson, track })
        }}
        onLeave={toMap}
      />
    )
  }
  // Here and not in the exercises, so that a new kind of exercise cannot forget it.
  const unapproved = step.options.filter((word) => !word.approved)
  return (
    <div
      ref={screen}
      className={`${styles.sizes} ${styles.lesson}`}
      data-moving={state.index > 0 || undefined}
    >
      <Scene />
      <div className={styles.top}>
        <button type="button" className={styles.leave} aria-label={t.leaveLesson} onClick={toMap}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M5 5l14 14M19 5L5 19" />
          </svg>
        </button>
        <progress aria-label={t.progress} value={state.index} max={state.steps.length} />
        {unapproved.length > 0 && (
          <p className={styles.notApproved}>
            {t.notApproved}: {unapproved.map((word) => word.latin).join(', ')}
          </p>
        )}
      </div>
      <step.exercise.View key={state.index} word={step.word} options={step.options} onNext={next} />
    </div>
  )
}
