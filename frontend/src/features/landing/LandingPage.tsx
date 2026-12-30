import { useEffect, useState, type CSSProperties } from 'react'
import { Link } from 'react-router'
import { getLesson, type Word } from '../../shared/api'
import { APP_NAME } from '../../shared/appName'
import { Confetti } from '../../shared/Confetti'
import { Drawing } from '../../shared/Drawing'
import { Elephant, tricks } from '../../shared/Elephant'
import { useLanguage } from '../../shared/language'
import { LanguageSwitch } from '../../shared/LanguageSwitch'
import { useMovement } from '../../shared/movement'
import { MovementButton } from '../../shared/MovementButton'
import { Stars } from '../../shared/Stars'
import { loadTrack } from '../../shared/track'
import { useLoad } from '../../shared/useLoad'
import { hasProgress } from '../progress/progress'
import parrot from '../lesson/world/art/parrot.svg?raw'
import { landmarkFor } from '../themes/map/landmarks'
import styles from './LandingPage.module.css'
import { Sky } from './Sky'

/** Tamil letters can consist of several characters, which must stay together. */
const letters = [...new Intl.Segmenter('ta', { granularity: 'grapheme' }).segment(APP_NAME.tamil)]

const parentIcons = [
  'M12 21S3 15 3 8.5A4.5 4.5 0 0 1 12 6a4.5 4.5 0 0 1 9 2.5C21 15 12 21 12 21Z',
  'M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6ZM8.5 12l2.5 2.5L15.5 9.5',
  'M3 12a9 9 0 1 0 18 0 9 9 0 1 0-18 0M8.5 14q3.5 4 7 0M9 9.5v.1M15 9.5v.1',
]

export function LandingPage() {
  const { t } = useLanguage()
  const [moving, toggleMovement] = useMovement()
  const mango = useWord('food-1', 'mango')
  const peacock = useWord('animals-2', 'peacock')

  // The map that led here can be scrolled far down.
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [])

  return (
    <div className={styles.landing} data-moving={moving}>
      <header className={styles.header}>
        <LanguageSwitch />
        <MovementButton moving={moving} onToggle={toggleMovement} />
      </header>
      <main>
        <section className={styles.hero}>
          <Sky />
          <h1 lang="ta" aria-label={APP_NAME.tamil} className={styles.name}>
            {letters.map(({ segment, index }, i) => (
              <span key={index} aria-hidden="true" style={{ '--letter': i } as CSSProperties}>
                <span>{segment}</span>
              </span>
            ))}
          </h1>
          <p className={styles.latin}>{APP_NAME.latin}</p>
          <p className={styles.about}>{t.landing.about}</p>
          {mango && <WordPhoto word={mango} />}
          {peacock && <WordPhoto word={peacock} />}
          <StartLink />
          <HappyElephant />
        </section>

        <section className={styles.section}>
          <h2>{t.landing.how}</h2>
          <ol className={styles.steps}>
            <li>
              <div className={styles.picture}>
                <Drawing svg={landmarkFor('animals')} className={styles.drawing} />
              </div>
              <h3>{t.landing.place.title}</h3>
              <p>{t.landing.place.text}</p>
            </li>
            <li>
              <div className={styles.picture}>
                <Drawing svg={parrot} className={styles.friend} />
                {mango && (
                  <div className={styles.word}>
                    <img src={mango.pictureUrl} alt="" />
                    <span lang="ta">{mango.tamil}</span>
                  </div>
                )}
              </div>
              <h3>{t.landing.lesson.title}</h3>
              <p>{t.landing.lesson.text}</p>
            </li>
            <li>
              <div className={styles.picture}>
                <Stars count={3} large />
              </div>
              <h3>{t.landing.stars.title}</h3>
              <p>{t.landing.stars.text}</p>
            </li>
          </ol>
        </section>

        <section className={`${styles.section} ${styles.parents}`}>
          <h2>{t.landing.parents}</h2>
          <ul>
            {[t.landing.free, t.landing.privacy, t.landing.age].map(({ title, text }, i) => (
              <li key={title}>
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d={parentIcons[i]} />
                </svg>
                <div>
                  <h3>{title}</h3>
                  <p>{text}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section className={`${styles.section} ${styles.ready}`}>
          <h2>{t.landing.ready}</h2>
          <StartLink />
        </section>
      </main>
    </div>
  )
}

/**
 * A word to show as an example. It comes from the API and is not written here, so that a word that
 * loses its approval is gone from this page too. The page works without it.
 */
function useWord(lessonId: string, wordId: string): Word | undefined {
  const lesson = useLoad((signal) => getLesson(lessonId, signal))
  if (lesson.status !== 'ready') return undefined
  return lesson.data.words.find((word) => word.id === wordId && word.approved)
}

function WordPhoto({ word }: { word: Word }) {
  const { language } = useLanguage()
  return (
    <div className={styles.photo}>
      <img src={word.pictureUrl} alt={word.meaning[language]} />
      <span lang="ta">{word.tamil}</span>
    </div>
  )
}

/** To the map used last. */
function StartLink() {
  const { t } = useLanguage()
  return (
    <Link to={`/${loadTrack()}`} className={styles.start}>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M7 4.5v15l12-7.5Z" />
      </svg>
      {hasProgress() ? t.landing.goOn : t.start}
    </Link>
  )
}

/** Waves when the page opens, and does another trick each time it is pressed. */
function HappyElephant() {
  const { t } = useLanguage()
  const [presses, setPresses] = useState(0)
  return (
    <button
      type="button"
      className={styles.elephant}
      aria-label={t.whatHappens(t.landing.elephant)}
      onClick={() => {
        setPresses(presses + 1)
      }}
    >
      <Elephant trick={tricks[presses % tricks.length]} />
      {presses > 0 && <Confetti key={presses} />}
    </button>
  )
}
