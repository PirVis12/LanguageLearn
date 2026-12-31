import { useEffect, useRef } from 'react'

/** Gets focus when a new step appears, so that screen readers read it. */
export function StepTitle({ text }: { text: string }) {
  const heading = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    heading.current?.focus()
    // Safari does not always scroll up to it from the bottom of the last question.
    heading.current?.scrollIntoView({ block: 'nearest' })
  }, [])

  return (
    <h1 ref={heading} tabIndex={-1}>
      {text}
    </h1>
  )
}
