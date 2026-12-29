import { useCallback, useEffect, useRef, useState } from 'react'

/** Plays one sound at a time, and stops when the component goes away. */
export function useSound() {
  const current = useRef<HTMLAudioElement>(null)
  const [failed, setFailed] = useState(false)

  const stop = useCallback(() => {
    current.current?.pause()
    current.current = null
  }, [])

  useEffect(() => stop, [stop])

  /** Plays the sounds one after the other. */
  const play = useCallback(
    async (...urls: string[]) => {
      stop()
      setFailed(false)
      for (const url of urls) {
        const audio = new Audio(url)
        current.current = audio
        const ended = new Promise<void>((resolve, reject) => {
          audio.onended = () => {
            resolve()
          }
          // Also fired by stop(), so that a sequence never waits forever.
          audio.onpause = () => {
            resolve()
          }
          audio.onerror = () => {
            reject(new Error('The sound could not be loaded'))
          }
        })
        try {
          await Promise.all([audio.play(), ended])
        } catch {
          if (current.current === audio) setFailed(true)
          return
        }
        if (current.current !== audio) return
      }
    },
    [stop],
  )

  return { play, stop, failed }
}
