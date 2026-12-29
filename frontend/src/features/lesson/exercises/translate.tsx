import { useLanguage } from '../../../shared/language'
import { Choice } from './Choice'
import type { Exercise, ExerciseProps } from './exercise'
import { TamilWord } from './TamilWord'
import styles from './writing.module.css'

function Translate(props: ExerciseProps) {
  const { language, t } = useLanguage()
  return (
    <Choice
      {...props}
      title={t.translate}
      prompt={<TamilWord word={props.word} large />}
      renderOption={(option) => <span className={styles.meaning}>{option.meaning[language]}</span>}
      stacked
    />
  )
}

/** Read the Tamil word, and choose what it means in the child's own language. */
export const translate: Exercise = { id: 'translate', optionCount: 3, View: Translate }
