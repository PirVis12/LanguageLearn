import { Link, Outlet, Route, Routes } from 'react-router'
import { CreditsPage } from '../features/credits/CreditsPage'
import { LessonPage } from '../features/lesson/LessonPage'
import { ThemesPage } from '../features/themes/ThemesPage'
import { LanguageSwitch } from '../shared/LanguageSwitch'
import { Message } from '../shared/Message'
import { useLanguage } from '../shared/language'
import styles from './App.module.css'

export function App() {
  const { t } = useLanguage()
  return (
    <Routes>
      {/* A lesson fills the screen and has its own way out. */}
      <Route
        path="/lessons/:lessonId"
        element={
          <main>
            <LessonPage />
          </main>
        }
      />
      <Route element={<WithHeader />}>
        <Route path="/" element={<ThemesPage />} />
        <Route element={<Page />}>
          <Route path="/credits" element={<CreditsPage />} />
          <Route path="*" element={<Message text={t.pageNotFound} />} />
        </Route>
      </Route>
    </Routes>
  )
}

function WithHeader() {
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
