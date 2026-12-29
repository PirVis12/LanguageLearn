import type { Word } from '../../../shared/api'
import styles from './TamilWord.module.css'

/** The word in Tamil script with the Latin spelling below. */
export function TamilWord({ word, large = false }: { word: Word; large?: boolean }) {
  return (
    <span className={large ? styles.large : styles.normal}>
      <strong lang="ta">{word.tamil}</strong> <span lang="ta-Latn">{word.latin}</span>
    </span>
  )
}
