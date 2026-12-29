import { useReducer } from 'react'
import { useNavigate, useParams } from 'react-router'
import { ApiError, getLesson, type Word } from '../../shared/api'
import { useLanguage } from '../../shared/language'
import { Message } from '../../shared/Message'
import { useLoad } from '../../shared/useLoad'
import { saveResult } from '../progress/progress'
import { DoneStep } from './DoneStep'
import { HearStep } from './HearStep'
import styles from './LessonPage.module.css'
import { nextStep, startLesson, starsFor, type LessonState, type Step } from './lessonSteps'
import { MeetStep } from './MeetStep'
import { SayStep } from './SayStep'
import { SeeStep } from './SeeStep'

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
      <Message text={t.loadFailed} action={{ label: t.tryAgain, onClick: lesson.retry }} />
    )
  }
  return <RunningLesson lessonId={lessonId} words={lesson.data.words} />
}

type Action = { type: 'next'; wasRight: boolean } | { type: 'restart'; words: Word[] }

function reduce(state: LessonState, action: Action): LessonState {
  return action.type === 'next' ? nextStep(state, action.wasRight) : startLesson(action.words)
}

function RunningLesson({ lessonId, words }: { lessonId: string; words: Word[] }) {
  const { t } = useLanguage()
  const navigate = useNavigate()
  const [state, dispatch] = useReducer(reduce, words, (initial) => startLesson(initial))
  const step = state.steps[state.index]
  const stars = starsFor(state.mistakes)

  function next(wasRight: boolean) {
    if (state.index === state.steps.length - 1 && wasRight) saveResult(lessonId, stars)
    dispatch({ type: 'next', wasRight })
  }

  if (!step) {
    return (
      <DoneStep
        stars={stars}
        wordCount={words.length}
        onAgain={() => {
          dispatch({ type: 'restart', words })
        }}
        onLeave={() => void navigate('/')}
      />
    )
  }
  return (
    <>
      <div className={styles.top}>
        <button
          type="button"
          className={styles.leave}
          aria-label={t.leaveLesson}
          onClick={() => void navigate('/')}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M5 5l14 14M19 5L5 19" />
          </svg>
        </button>
        <progress aria-label={t.progress} value={state.index} max={state.steps.length} />
      </div>
      <StepView key={state.index} step={step} onNext={next} />
    </>
  )
}

function StepView({ step, onNext }: { step: Step; onNext: (wasRight: boolean) => void }) {
  switch (step.kind) {
    case 'meet':
      return <MeetStep word={step.word} onNext={onNext} />
    case 'hear':
      return <HearStep word={step.word} options={step.options} onNext={onNext} />
    case 'see':
      return <SeeStep word={step.word} options={step.options} onNext={onNext} />
    case 'say':
      return <SayStep word={step.word} onNext={onNext} />
  }
}
