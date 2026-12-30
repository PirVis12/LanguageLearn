import { Link, Route, Routes } from 'react-router'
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
    <>
      <header className={styles.header}>
        <Link to="/" className={styles.home}>
          <img src="/elephant.svg" alt="" width="56" height="50" />
          {t.home}
        </Link>
        <LanguageSwitch />
      </header>
      <main className={styles.main}>
        <Routes>
          <Route path="/" element={<ThemesPage />} />
          <Route path="/lessons/:lessonId" element={<LessonPage />} />
          <Route path="/credits" element={<CreditsPage />} />
          <Route path="*" element={<Message text={t.pageNotFound} />} />
        </Routes>
      </main>
    </>
  )
}
