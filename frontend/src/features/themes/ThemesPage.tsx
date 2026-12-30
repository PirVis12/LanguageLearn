import { useRef, useState } from 'react'
import { Link } from 'react-router'
import { getThemes } from '../../shared/api'
import { useLanguage } from '../../shared/language'
import { Message } from '../../shared/Message'
import { Stars } from '../../shared/Stars'
import { useLoad } from '../../shared/useLoad'
import { DeleteProgress } from '../progress/DeleteProgress'
import { loadProgress } from '../progress/progress'
import styles from './ThemesPage.module.css'

export function ThemesPage() {
  const { language, t } = useLanguage()
  const themes = useLoad(getThemes)
  const [progress, setProgress] = useState(loadProgress)
  const [deleted, setDeleted] = useState(false)
  const title = useRef<HTMLHeadingElement>(null)

  if (themes.status === 'loading') return <Message text={t.loading} />
  if (themes.status === 'failed') {
    return <Message text={t.loadFailed} action={{ label: t.tryAgain, onClick: themes.retry }} />
  }
  if (themes.data.length === 0) return <Message text={t.noThemes} />

  function showDeleted() {
    setProgress(loadProgress())
    setDeleted(true)
    // The button that had focus disappears together with the stars.
    title.current?.focus()
  }

  return (
    <>
      <h1 ref={title} tabIndex={-1} className={styles.title}>
        {t.chooseTheme}
      </h1>
      <p role="status" className={styles.status}>
        {deleted && t.progressDeleted}
      </p>
      <ul className={styles.themes}>
        {themes.data.map((theme) => (
          <li key={theme.id} className={styles.theme}>
            <img src={theme.pictureUrl} alt="" />
            <h2>{theme.name[language]}</h2>
            <ul className={styles.lessons}>
              {theme.lessonIds.map((id, index) => (
                <li key={id}>
                  <Link to={`/lessons/${id}`} className={styles.lesson}>
                    {t.lesson(index + 1)}
                    <Stars count={progress[id]?.stars ?? 0} />
                  </Link>
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
      <div className={styles.footer}>
        <Link to="/credits" className={styles.credits}>
          {t.credits}
        </Link>
        {Object.keys(progress).length > 0 && <DeleteProgress onDeleted={showDeleted} />}
      </div>
    </>
  )
}
