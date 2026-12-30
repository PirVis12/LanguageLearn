import { useReducer } from 'react'
import { useNavigate, useParams } from 'react-router'
import { ApiError, getLesson, type Word } from '../../shared/api'
import { useLanguage } from '../../shared/language'
import { Message } from '../../shared/Message'
import { useLoad } from '../../shared/useLoad'
import { loadProgress, saveResult } from '../progress/progress'
import { STARS_TO_UNLOCK } from '../progress/unlock'
import { DoneStep } from './DoneStep'
import styles from './LessonPage.module.css'
import { lessonPlan } from './lessonPlan'
import { WorldContext, worldFor } from './world/world'
import { Scene } from './world/Scene'
import { nextStep, startLesson, starsFor, type LessonState } from './lessonSteps'

export function LessonPage() {
  const { lessonId = '' } = useParams()
  return <LoadedLesson key={lessonId} lessonId={lessonId} />
}

function LoadedLesson({ lessonId }: { lessonId: string }) {
  const { t } = useLanguage()
  const navigate = useNavigate()
  const lesson = useLoad((signal) => getLesson(lessonId, signal))

  if (lesson.status === 'loading') return <Message text={t.loading} />
  if (lesson.status === 'failed') {
    return lesson.error instanceof ApiError && lesson.error.status === 404 ? (
      <Message
        text={t.lessonNotFound}
        action={{ label: t.chooseTheme, onClick: () => void navigate('/') }}
      />
    ) : (
      <Message
        text={t.loadFailed}
        action={{ label: t.tryAgain, onClick: lesson.retry }}
        otherAction={{ label: t.toMap, onClick: () => void navigate('/') }}
      />
    )
  }
  return (
    <WorldContext value={worldFor(lesson.data.themeId)}>
      <RunningLesson lessonId={lessonId} words={lesson.data.words} />
    </WorldContext>
  )
}

type Action = { type: 'next'; wasRight: boolean } | { type: 'restart'; words: Word[] }

function reduce(state: LessonState, action: Action): LessonState {
  return action.type === 'next'
    ? nextStep(state, action.wasRight)
    : startLesson(action.words, lessonPlan)
}

function RunningLesson({ lessonId, words }: { lessonId: string; words: Word[] }) {
  const { t } = useLanguage()
  const navigate = useNavigate()
  const [state, dispatch] = useReducer(reduce, words, (initial) => startLesson(initial, lessonPlan))
  const step = state.steps[state.index]
  const stars = starsFor(state.mistakes)

  function next(wasRight: boolean) {
    if (state.index === state.steps.length - 1 && wasRight) saveResult(lessonId, stars)
    dispatch({ type: 'next', wasRight })
  }

  // The map starts from here, so that the elephant can walk on from this lesson.
  const toMap = () => void navigate('/', { state: { from: lessonId } })

  if (!step) {
    return (
      <DoneStep
        canGoOn={(loadProgress()[lessonId]?.stars ?? 0) >= STARS_TO_UNLOCK}
        stars={stars}
        wordCount={words.length}
        onAgain={() => {
          dispatch({ type: 'restart', words })
        }}
        onLeave={toMap}
      />
    )
  }
  return (
    <div className={styles.lesson}>
      <Scene />
      <div className={styles.top}>
        <button type="button" className={styles.leave} aria-label={t.leaveLesson} onClick={toMap}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M5 5l14 14M19 5L5 19" />
          </svg>
        </button>
        <progress aria-label={t.progress} value={state.index} max={state.steps.length} />
      </div>
      <step.exercise.View key={state.index} word={step.word} options={step.options} onNext={next} />
    </div>
  )
}
