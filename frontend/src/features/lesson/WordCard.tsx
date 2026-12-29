import type { Word } from '../../shared/api'
import { useLanguage } from '../../shared/language'
import styles from './WordCard.module.css'

/** The picture with the word in Tamil, in Latin letters and in the child's language. */
export function WordCard({ word }: { word: Word }) {
  const { language, t } = useLanguage()
  return (
    <div className={styles.card}>
      <img src={word.pictureUrl} alt="" />
      <p className={styles.tamil} lang="ta">
        {word.tamil}
      </p>
      <p className={styles.latin} lang="ta-Latn">
        {word.latin}
      </p>
      <p className={styles.meaning}>{word.meaning[language]}</p>
      {!word.approved && <p className={styles.notApproved}>{t.notApproved}</p>}
    </div>
  )
}
