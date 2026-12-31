import { useEffect, useRef, type ReactNode } from 'react'
import { StepTitle } from './StepTitle'
import styles from './StepLayout.module.css'
import { Friend } from './world/Friend'
import { Guide } from './world/Guide'

interface StepLayoutProps {
  title: string
  /** What the friend of this theme says or shows. */
  prompt: ReactNode
  /** Set when the child has answered. The elephant and the bottom bar show it. */
  answer?: 'right' | 'wrong' | undefined
  /** What the child answers with. */
  children?: ReactNode
  /** The hint before the answer, and the feedback after it. */
  message: ReactNode
  /** The one main button. It has the same place all the time, so that nobody has to look for it. */
  button: ReactNode
}

const moods = { right: 'happy', wrong: 'kind' } as const

export function StepLayout({ title, prompt, answer, children, message, button }: StepLayoutProps) {
  const footer = useRef<HTMLDivElement>(null)

  useEffect(() => {
    // With large text the footer can be below the screen. Firefox does not scroll to the feedback
    // that gets focus if a part of it is in view, and the main button is needed too.
    if (answer) footer.current?.scrollIntoView({ block: 'nearest' })
  }, [answer])

  return (
    <section className={styles.step}>
      <div className={styles.task} data-task>
        <StepTitle text={title} />
        <div className={styles.asking}>
          <Friend mood={answer === 'right' ? 'happy' : 'curious'} />
          <div className={styles.speech}>{prompt}</div>
          <Guide {...(answer && { mood: moods[answer] })} />
        </div>
        {children}
      </div>
      <div ref={footer} className={styles.footer} data-answer={answer}>
        <div className={styles.message}>{message}</div>
        {button}
      </div>
    </section>
  )
}
