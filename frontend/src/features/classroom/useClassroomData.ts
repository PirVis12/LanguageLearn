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
 * `load` must be the same function each time. If loading in the background fails, 'keep' leaves the
 * page as it is, for a page with forms, and 'showError' removes what may be old.
 */
export function useClassroomData<T>(load: () => Promise<T>, whenFailing: 'keep' | 'showError') {
  const [state, setState] = useState<State<T>>({ status: 'loading' })
  const started = useRef(0)
  const shown = useRef(0)

  const refresh = useCallback(
    async (inBackground = false) => {
      const request = ++started.current
      const next = await load().then(
        (data): State<T> => ({ status: 'ready', data }),
        (error: unknown): State<T> => ({ status: statusOf(error) }),
      )
      // First, so that an earlier request that is still going on can be shown.
      if (inBackground && next.status === 'failed' && whenFailing === 'keep') return
      if (request < shown.current) return
      shown.current = request
      setState(next)
    },
    [load, whenFailing],
  )

  useEffect(() => {
    void refresh()
    const onFocus = () => void refresh(true)
    window.addEventListener('focus', onFocus)
    return () => {
      window.removeEventListener('focus', onFocus)
    }
  }, [refresh])

  return { state, refresh }
}
