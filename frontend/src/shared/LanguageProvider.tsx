import { useEffect, useState, type ReactNode } from 'react'
import { LanguageContext, loadLanguage, saveLanguage } from './language'
import { texts, type Language } from './texts'

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setState] = useState(loadLanguage)

  useEffect(() => {
    document.documentElement.lang = language
  }, [language])

  function setLanguage(next: Language) {
    saveLanguage(next)
    setState(next)
  }

  return (
    <LanguageContext value={{ language, setLanguage, t: texts[language] }}>
      {children}
    </LanguageContext>
  )
}
