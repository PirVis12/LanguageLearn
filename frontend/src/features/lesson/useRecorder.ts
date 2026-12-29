import { useCallback, useEffect, useRef, useState } from 'react'

export type RecorderStatus = 'idle' | 'starting' | 'recording' | 'recorded' | 'unavailable'

/** Long enough for one word, and stops a recording the child has forgotten. */
const MAX_MS = 5000

/** Records in memory only. Everything is released when the component goes away. */
export function useRecorder() {
  const [status, setStatus] = useState<RecorderStatus>('idle')
  const [url, setUrl] = useState<string>()
  const recorder = useRef<MediaRecorder>(null)
  const recordingUrl = useRef<string>(undefined)
  const gone = useRef(false)

  const forget = useCallback(() => {
    if (recordingUrl.current !== undefined) URL.revokeObjectURL(recordingUrl.current)
    recordingUrl.current = undefined
  }, [])

  const stop = useCallback(() => {
    if (recorder.current?.state === 'recording') recorder.current.stop()
  }, [])

  useEffect(() => {
    gone.current = false
    return () => {
      gone.current = true
      stop()
      forget()
    }
  }, [stop, forget])

  const start = useCallback(async () => {
    setStatus('starting')
    let stream: MediaStream | undefined
    const release = () => {
      stream?.getTracks().forEach((track) => {
        track.stop()
      })
    }
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      if (gone.current) {
        release()
        return
      }
      const active = new MediaRecorder(stream)
      const chunks: Blob[] = []
      const timer = setTimeout(stop, MAX_MS)
      active.ondataavailable = (event) => {
        chunks.push(event.data)
      }
      active.onstop = () => {
        clearTimeout(timer)
        release()
        if (gone.current) return
        forget()
        recordingUrl.current = URL.createObjectURL(new Blob(chunks, { type: active.mimeType }))
        setUrl(recordingUrl.current)
        setStatus('recorded')
      }
      recorder.current = active
      active.start()
      setStatus('recording')
    } catch {
      // No microphone, no permission, or a browser that cannot record.
      release()
      if (!gone.current) setStatus('unavailable')
    }
  }, [forget, stop])

  return { status, url, start, stop }
}
