import { useLanguage } from '../../../shared/language'
import { Choice } from './Choice'
import type { Exercise, ExerciseProps } from './exercise'
import { TamilWord } from './TamilWord'

function ReadWord(props: ExerciseProps) {
  const { language, t } = useLanguage()
  return (
    <Choice
      {...props}
      title={t.readWord}
      prompt={<TamilWord word={props.word} large />}
      renderOption={(option) => <img src={option.pictureUrl} alt={option.meaning[language]} />}
    />
  )
}

/** Read the Tamil word, and choose the right picture. */
export const readWord: Exercise = { id: 'read-word', optionCount: 3, View: ReadWord }
