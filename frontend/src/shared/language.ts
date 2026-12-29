import { createContext, useContext } from 'react'
import { texts, type Language, type Texts } from './texts'

export interface LanguageValue {
  language: Language
  setLanguage: (language: Language) => void
  t: Texts
}

export const LanguageContext = createContext<LanguageValue>({
  language: 'en',
  setLanguage: () => undefined,
  t: texts.en,
})

export function useLanguage() {
  return useContext(LanguageContext)
}

const KEY = 'languagelearn.language'

export function loadLanguage(): Language {
  const stored = localStorage.getItem(KEY)
  if (stored === 'nb' || stored === 'en') return stored
  return /^(nb|nn|no)\b/.test(navigator.language) ? 'nb' : 'en'
}

export function saveLanguage(language: Language) {
  localStorage.setItem(KEY, language)
}
