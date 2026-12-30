import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { getAccount, getChildren, type Child } from '../../shared/api'
import { sendUnsent } from '../progress/childCopy'
import { loadPlayer, PLAYER, savePlayer } from '../progress/progress'
import { PlayersContext, type Players } from './players'

export function PlayersProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<Players['status']>('loading')
  const [list, setList] = useState<Child[]>([])
  const [playerId, setPlayerId] = useState(loadPlayer)

  const choose = useCallback((id: number | undefined) => {
    savePlayer(id)
    setPlayerId(id)
  }, [])

  const refresh = useCallback(async () => {
    try {
      const { username } = await getAccount()
      const found = username === null ? [] : await getChildren()
      setList(found)
      // Also when the login has run out. Otherwise the next to play would get this child's stars. What
      // has not been sent stays in the browser until an adult logs in again.
      const id = loadPlayer()
      choose(found.some((child) => child.id === id) ? id : undefined)
      sendUnsent(found.map((child) => child.id))
      setStatus('ready')
    } catch {
      setStatus('failed')
    }
  }, [choose])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- it is set when the answer comes
    void refresh()

    // Another tab can have changed who plays, or logged out.
    function onStorage(event: StorageEvent) {
      if (event.key !== PLAYER) return
      setPlayerId(loadPlayer())
      void refresh()
    }
    function onFocus() {
      void refresh()
    }
    window.addEventListener('storage', onStorage)
    window.addEventListener('focus', onFocus)
    return () => {
      window.removeEventListener('storage', onStorage)
      window.removeEventListener('focus', onFocus)
    }
  }, [refresh])

  return (
    <PlayersContext
      value={{
        status,
        list,
        player: list.find((child) => child.id === playerId),
        choose: (child) => {
          choose(child?.id)
        },
        refresh,
        forget: () => {
          setList([])
          choose(undefined)
        },
      }}
    >
      {children}
    </PlayersContext>
  )
}
