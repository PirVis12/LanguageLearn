import { useEffect, useState } from 'react'
import { tricks } from '../../../shared/Elephant'

/** A small trick now and then, for an elephant that waits. */
export function useTricks(active: boolean) {
  const [count, setCount] = useState(0)

  useEffect(() => {
    if (!active) return
    const timer = setInterval(() => {
      setCount((current) => current + 1)
    }, 6000)
    return () => {
      clearInterval(timer)
    }
  }, [active])

  return count === 0 ? undefined : tricks[count % tricks.length]
}
