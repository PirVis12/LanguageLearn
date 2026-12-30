import type { ReactNode } from 'react'
import { Link, Navigate, Outlet, Route, Routes, useNavigate, useParams } from 'react-router'
import { CreditsPage } from '../features/credits/CreditsPage'
import { LessonPage } from '../features/lesson/LessonPage'
import { ThemesPage } from '../features/themes/ThemesPage'
import { LanguageSwitch } from '../shared/LanguageSwitch'
import { Message } from '../shared/Message'
import { useLanguage } from '../shared/language'
import { loadTrack, toTrack, type Track } from '../shared/track'
import styles from './App.module.css'
import { MapSwitch } from './MapSwitch'

export function App() {
  return (
    <Routes>
      {/* A lesson fills the screen and has its own way out. */}
      <Route
        path="/:track/lessons/:lessonId"
        element={
          <main>
            <OnTrack show={(track) => <LessonPage track={track} />} />
          </main>
        }
      />
      <Route element={<WithHeader />}>
        <Route path="/" element={<LastMap />} />
        <Route
          path="/:track"
          element={<OnTrack show={(track) => <ThemesPage track={track} />} />}
        />
        <Route element={<Page />}>
          <Route path="/credits" element={<CreditsPage />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Route>
    </Routes>
  )
}

/** A component of its own, so that the last map is read on every visit and not only the first. */
function LastMap() {
  return <Navigate to={`/${loadTrack()}`} replace />
}

/** The address can name a map that does not exist. */
function OnTrack({ show }: { show: (track: Track) => ReactNode }) {
  const track = toTrack(useParams().track)
  return track ? show(track) : <NotFound />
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
  const onMap = toTrack(useParams().track) !== undefined
  return (
    <>
      <header className={styles.header}>
        <Link to="/" className={styles.home}>
          <img src="/elephant.svg" alt="" width="62" height="56" />
          <span>
            <span lang="ta" className={styles.name}>
              தமிழ்லிங்கோ
            </span>{' '}
            <span className={styles.latin}>Tamizhlingo</span>
          </span>
        </Link>
        {onMap && <MapSwitch />}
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
