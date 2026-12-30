import styles from './form.module.css'

/** What is wrong in a form. Always on the page, because some screen readers miss a new alert. */
export function Problem({ text }: { text: string | undefined }) {
  return (
    <div role="alert" className={styles.alert}>
      {text !== undefined && <p>{text}</p>}
    </div>
  )
}
