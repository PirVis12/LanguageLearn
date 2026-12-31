import { useLanguage } from '../../../shared/language'
import type { Exercise, ExerciseProps } from './exercise'
import { manyExtraLetters } from './letters'
import { Writing } from './Writing'

function RememberWord(props: ExerciseProps) {
  const { t } = useLanguage()
  return (
    <Writing
      {...props}
      title={t.rememberWord}
      extra={(word, options) => manyExtraLetters(word, options)}
      fromMemory
    />
  )
}

/** Write the word without seeing how it sounds, and choose between more letters. */
export const rememberWord: Exercise = { id: 'remember-word', optionCount: 3, View: RememberWord }
