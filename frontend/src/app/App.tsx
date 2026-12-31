import type { ReactNode } from 'react'
import { Link, Outlet, Route, Routes, useNavigate, useParams } from 'react-router'
import { AccountPage } from '../features/account/AccountPage'
import { ClassroomsPage } from '../features/classroom/ClassroomsPage'
import { Preview } from '../features/classroom/Preview'
import { ProgressPage } from '../features/classroom/ProgressPage'
import { CreditsPage } from '../features/credits/CreditsPage'
import { LandingPage } from '../features/landing/LandingPage'
import { LessonPage } from '../features/lesson/LessonPage'
import { PlayerGate } from '../features/players/PlayerGate'
import { ThemesPage } from '../features/themes/ThemesPage'
import { usePlay } from '../features/progress/play'
import { APP_NAME } from '../shared/appName'
import { LanguageSwitch } from '../shared/LanguageSwitch'
import { Message } from '../shared/Message'
import { useLanguage } from '../shared/language'
import { loadTrack, toTrack, type Track } from '../shared/track'
import styles from './App.module.css'
import { MapSwitch } from './MapSwitch'

/** The same for a child who plays and a teacher who only looks. */
const maps = (
  <>
    {/* A lesson fills the screen and has its own way out. */}
    <Route
      path=":track/lessons/:lessonId"
      element={
        <main>
          <OnTrack show={(track) => <LessonPage track={track} />} />
        </main>
      }
    />
    <Route element={<WithHeader />}>
      <Route path=":track" element={<OnTrack show={(track) => <ThemesPage track={track} />} />} />
    </Route>
  </>
)

export function App() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      {maps}
      <Route path="/preview" element={<Preview />}>
        {maps}
      </Route>
      <Route element={<WithHeader />}>
        <Route element={<Page />}>
          <Route path="/account" element={<AccountPage />} />
          <Route path="/classrooms" element={<ClassroomsPage />} />
          <Route path="/classrooms/:classroom" element={<ProgressPage />} />
          <Route path="/credits" element={<CreditsPage />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Route>
    </Routes>
  )
}

/** The address can name a map that does not exist. */
function OnTrack({ show }: { show: (track: Track) => ReactNode }) {
  const track = toTrack(useParams().track)
  return track ? <PlayerGate>{show(track)}</PlayerGate> : <NotFound />
}

function NotFound() {
  const { t } = useLanguage()
  const navigate = useNavigate()
  return (
    <Message
      text={t.pageNotFound}
      action={{ label: t.toMap, onClick: () => void navigate(`/${loadTrack()}`) }}
    />
  )
}

function WithHeader() {
  const track = toTrack(useParams().track)
  const { looking, mapPath } = usePlay()
  return (
    <>
      <header className={styles.header}>
        {/* The front page leads to the real map, where stars are saved. */}
        <Link to={looking && track ? mapPath(track) : '/'} className={styles.home}>
          <img src="/elephant.svg" alt="" width="62" height="56" />
          <span>
            <span lang="ta" className={styles.name}>
              {APP_NAME.tamil}
            </span>{' '}
            <span className={styles.latin}>{APP_NAME.latin}</span>
          </span>
        </Link>
        {track && <MapSwitch />}
        <LanguageSwitch />
      </header>
      <main>
        <Outlet />
      </main>
    </>
  )
}

/** The map goes from edge to edge. Other pages have space around them. */
function Page() {
  return (
    <div className={styles.page}>
      <Outlet />
    </div>
  )
}
