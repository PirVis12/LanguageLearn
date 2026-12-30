import { Link } from 'react-router'
import { getThemes } from '../../shared/api'
import { useLanguage } from '../../shared/language'
import { Message } from '../../shared/Message'
import { Stars } from '../../shared/Stars'
import { useLoad } from '../../shared/useLoad'
import { loadProgress } from '../progress/progress'
import styles from './ThemesPage.module.css'

export function ThemesPage() {
  const { language, t } = useLanguage()
  const themes = useLoad(getThemes)

  if (themes.status === 'loading') return <Message text={t.loading} />
  if (themes.status === 'failed') {
    return <Message text={t.loadFailed} action={{ label: t.tryAgain, onClick: themes.retry }} />
  }
  if (themes.data.length === 0) return <Message text={t.noThemes} />

  const progress = loadProgress()
  return (
    <>
      <h1 className={styles.title}>{t.chooseTheme}</h1>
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
      <Link to="/credits" className={styles.credits}>
        {t.credits}
      </Link>
    </>
  )
}
