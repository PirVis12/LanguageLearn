import { useLanguage } from './language'
import { ToggleGroup } from './ToggleGroup'

const options = [
  { id: 'nb', name: 'Norsk', lang: 'nb' },
  { id: 'en', name: 'English', lang: 'en' },
] as const

export function LanguageSwitch() {
  const { language, setLanguage, t } = useLanguage()
  return (
    <ToggleGroup
      label={t.chooseLanguage}
      options={[...options]}
      chosen={language}
      onChoose={setLanguage}
    />
  )
}
