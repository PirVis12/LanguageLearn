import styles from './LanguageSwitch.module.css'
import { useLanguage } from './language'
import type { Language } from './texts'

const names: Record<Language, string> = { nb: 'Norsk', en: 'English' }

export function LanguageSwitch() {
  const { language, setLanguage, t } = useLanguage()
  return (
    <div role="group" aria-label={t.chooseLanguage} className={styles.group}>
      {(['nb', 'en'] as const).map((option) => (
        <button
          key={option}
          type="button"
          lang={option}
          aria-pressed={language === option}
          onClick={() => {
            setLanguage(option)
          }}
        >
          {names[option]}
        </button>
      ))}
    </div>
  )
}
