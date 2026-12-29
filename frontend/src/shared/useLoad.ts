import { useEffect, useState } from 'react'

export type Load<T> =
  | { status: 'loading' }
  | { status: 'failed'; error: unknown; retry: () => void }
  | { status: 'ready'; data: T }

/** Loads once per mount. Give the component a key to load again for another id. */
export function useLoad<T>(load: (signal: AbortSignal) => Promise<T>): Load<T> {
  const [loader] = useState(() => load)
  const [attempt, setAttempt] = useState(0)
  const [state, setState] = useState<Load<T>>({ status: 'loading' })

  useEffect(() => {
    const controller = new AbortController()
    loader(controller.signal).then(
      (data) => {
        if (!controller.signal.aborted) setState({ status: 'ready', data })
      },
      (error: unknown) => {
        if (controller.signal.aborted) return
        setState({
          status: 'failed',
          error,
          retry: () => {
            setState({ status: 'loading' })
            setAttempt((n) => n + 1)
          },
        })
      },
    )
    return () => {
      controller.abort()
    }
  }, [loader, attempt])

  return state
}
