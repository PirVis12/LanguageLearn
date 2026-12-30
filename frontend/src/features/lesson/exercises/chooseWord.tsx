import { useLanguage } from '../../../shared/language'
import { Choice } from './Choice'
import styles from './Choice.module.css'
import type { Exercise, ExerciseProps } from './exercise'
import { StartHint } from './Hint'
import { startOf } from './letters'
import { TamilWord } from './TamilWord'

function ChooseWord(props: ExerciseProps) {
  const { language, t } = useLanguage()
  const { word, options } = props
  const others = options.map((option) => option.tamil)
  return (
    <Choice
      {...props}
      title={t.chooseWord}
      prompt={<img className={styles.picture} src={word.pictureUrl} alt={word.meaning[language]} />}
      hint={<StartHint start={startOf(word.tamil, others)} />}
      renderOption={(option) => <TamilWord word={option} />}
      stacked
    />
  )
}

/** See the picture, and choose the right Tamil word. */
export const chooseWord: Exercise = { id: 'choose-word', optionCount: 3, View: ChooseWord }
