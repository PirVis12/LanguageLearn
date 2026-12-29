import styles from './Stars.module.css'
import { useLanguage } from './language'

export function Stars({ count, large = false }: { count: number; large?: boolean }) {
  const { t } = useLanguage()
  return (
    <span role="img" aria-label={t.stars(count)} className={large ? styles.large : styles.stars}>
      {[1, 2, 3].map((star) => (
        <svg
          key={star}
          viewBox="0 0 24 24"
          className={star <= count ? styles.earned : styles.empty}
        >
          <path d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5L2.5 9.4l6.6-.9z" />
        </svg>
      ))}
    </span>
  )
}
