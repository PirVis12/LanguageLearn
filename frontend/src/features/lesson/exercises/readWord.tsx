import { useLanguage } from '../../../shared/language'
import { Choice } from './Choice'
import type { Exercise, ExerciseProps } from './exercise'
import { MeaningHint } from './Hint'
import { TamilWord } from './TamilWord'

function ReadWord(props: ExerciseProps) {
  const { language, t } = useLanguage()
  return (
    <Choice
      {...props}
      title={t.readWord}
      prompt={<TamilWord word={props.word} large />}
      hint={<MeaningHint word={props.word} />}
      renderOption={(option) => <img src={option.pictureUrl} alt={option.meaning[language]} />}
    />
  )
}

/** Read the Tamil word, and choose the right picture. */
export const readWord: Exercise = { id: 'read-word', optionCount: 3, View: ReadWord }
