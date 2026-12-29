import { useEffect, useRef, type ReactNode } from 'react'
import styles from './StepLayout.module.css'

interface StepLayoutProps {
  title: string
  children: ReactNode
  /** Feedback and the main button. */
  footer: ReactNode
}

export function StepLayout({ title, children, footer }: StepLayoutProps) {
  const heading = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    heading.current?.focus()
  }, [])

  return (
    <section className={styles.step}>
      <h1 ref={heading} tabIndex={-1}>
        {title}
      </h1>
      {children}
      <div className={styles.footer}>{footer}</div>
    </section>
  )
}
