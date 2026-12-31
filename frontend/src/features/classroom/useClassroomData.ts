import { useCallback, useEffect, useRef, useState } from 'react'
import { ApiError } from '../../shared/api'
import { isLoggedOut } from '../account/password'

type State<T> =
  { status: 'loading' | 'failed' | 'loggedOut' | 'gone' } | { status: 'ready'; data: T }

function statusOf(error: unknown) {
  if (isLoggedOut(error)) return 'loggedOut'
  return error instanceof ApiError && error.status === 404 ? 'gone' : 'failed'
}

/**
 * Loads something about pupils, and again when the window gets focus: somebody can have logged out
 * in another tab, or a parent can have taken a child out, and then it must not stay on the screen.
 * `load` must be the same function each time.
 */
export function useClassroomData<T>(load: () => Promise<T>) {
  const [state, setState] = useState<State<T>>({ status: 'loading' })
  const latest = useRef(0)

  const refresh = useCallback(
    async (inBackground = false) => {
      const request = ++latest.current
      const next = await load().then(
        (data): State<T> => ({ status: 'ready', data }),
        (error: unknown): State<T> => ({ status: statusOf(error) }),
      )
      if (request !== latest.current) return
      // Nobody asked for this, so a form that is open is not taken away.
      if (inBackground && next.status === 'failed') return
      setState(next)
    },
    [load],
  )

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- it is set when the answer comes
    void refresh()
    const onFocus = () => void refresh(true)
    window.addEventListener('focus', onFocus)
    return () => {
      window.removeEventListener('focus', onFocus)
    }
  }, [refresh])

  return { state, refresh }
}
