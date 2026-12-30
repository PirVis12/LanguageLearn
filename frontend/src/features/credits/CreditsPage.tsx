import { getCredits, type Credit } from '../../shared/api'
import { useLanguage } from '../../shared/language'
import { Message } from '../../shared/Message'
import { useLoad } from '../../shared/useLoad'
import styles from './CreditsPage.module.css'

/** The link to this page is at the bottom of the home screen, so start again from the top. */
function focus(heading: HTMLElement | null) {
  heading?.focus()
}

export function CreditsPage() {
  const { t } = useLanguage()
  const credits = useLoad(getCredits)

  if (credits.status === 'loading') return <Message text={t.loading} />
  if (credits.status === 'failed') {
    return <Message text={t.loadFailed} action={{ label: t.tryAgain, onClick: credits.retry }} />
  }

  return (
    <>
      <h1 ref={focus} tabIndex={-1} className={styles.title}>
        {t.credits}
      </h1>
      <p>{t.creditsForAdults}</p>
      <p>{t.creditsDrawings}</p>
      <ul className={styles.credits}>
        {credits.data.map((credit) => (
          <CreditItem key={credit.wordId} credit={credit} />
        ))}
      </ul>
    </>
  )
}

function CreditItem({ credit }: { credit: Credit }) {
  const { language, t } = useLanguage()
  const name = credit.meaning[language]
  return (
    <li className={styles.credit}>
      <img src={credit.pictureUrl} alt="" loading="lazy" />
      <div>
        <h2>{name}</h2>
        <p>{t.photoBy(credit.author)}</p>
        {credit.cropped && <p>{t.cropped}</p>}
        <p className={styles.links}>
          <ExternalLink href={credit.source} text={t.originalPhoto} about={name} />
          {credit.licenceUrl ? (
            <ExternalLink href={credit.licenceUrl} text={credit.licence} about={name} />
          ) : (
            credit.licence
          )}
        </p>
      </div>
    </li>
  )
}

/** The label says which picture the link is about, since the visible text is the same for all. */
function ExternalLink({ href, text, about }: { href: string; text: string; about: string }) {
  return (
    <a href={href} target="_blank" rel="noreferrer" aria-label={`${text}: ${about}`}>
      {text}
    </a>
  )
}
