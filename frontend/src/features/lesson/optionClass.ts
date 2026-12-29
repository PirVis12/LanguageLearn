import styles from './options.module.css'

/** After an answer, the right option is always marked, and so is a wrong choice. */
export function optionClass(isAnswer: boolean, isChosen: boolean, answered: boolean) {
  if (!answered) return isChosen ? styles.selected : styles.option
  if (isAnswer) return styles.answer
  return isChosen ? styles.mistake : styles.faded
}
