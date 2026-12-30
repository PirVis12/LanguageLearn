import type { ReactNode } from 'react'
import { StepTitle } from './StepTitle'
import styles from './StepLayout.module.css'
import { Guide } from './world/Guide'
import { useWorld } from './world/world'

interface StepLayoutProps {
  title: string
  /** What the friend of this theme says or shows. */
  prompt: ReactNode
  /** Set when the child has answered. The elephant and the bottom bar show it. */
  answer?: 'right' | 'wrong' | undefined
  /** What the child answers with. */
  children?: ReactNode
  /** Feedback and the main button. */
  footer: ReactNode
}

const moods = { right: 'happy', wrong: 'kind' } as const

export function StepLayout({ title, prompt, answer, children, footer }: StepLayoutProps) {
  const { friend } = useWorld()
  return (
    <section className={styles.step}>
      <div className={styles.task}>
        <StepTitle text={title} />
        <div className={styles.asking}>
          <img className={styles.friend} src={friend} alt="" />
          <div className={styles.speech}>{prompt}</div>
          <Guide {...(answer && { mood: moods[answer] })} />
        </div>
        {children}
      </div>
      <div className={styles.footer} data-answer={answer}>
        {footer}
      </div>
    </section>
  )
}
