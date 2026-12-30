import styles from './Stars.module.css'
import { useLanguage } from './language'
import { STAR } from './star'

export function Stars({ count, large = false }: { count: number; large?: boolean }) {
  const { t } = useLanguage()
  return (
    <span role="img" aria-label={t.stars(count)} className={large ? styles.large : styles.stars}>
      {[1, 2, 3].map((star) => (
        <svg
          key={star}
          viewBox="0 0 24 24"
          data-earned={star <= count || undefined}
          className={star <= count ? styles.earned : styles.empty}
        >
          <path d={STAR} />
        </svg>
      ))}
    </span>
  )
}
