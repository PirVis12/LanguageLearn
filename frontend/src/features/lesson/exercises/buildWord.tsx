import { useLanguage } from '../../../shared/language'
import type { Exercise, ExerciseProps } from './exercise'
import { extraLetters } from './letters'
import { Writing } from './Writing'

function BuildWord(props: ExerciseProps) {
  const { t } = useLanguage()
  return <Writing {...props} title={t.buildWord} extra={extraLetters} />
}

/** Translate into Tamil by tapping the letters in order. A second tap takes a letter away. */
export const buildWord: Exercise = { id: 'build-word', optionCount: 3, View: BuildWord }
