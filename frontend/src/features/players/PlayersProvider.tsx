import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { getAccount, getChildren, type Child } from '../../shared/api'
import { sync } from '../progress/childCopy'
import { loadPlayer, savePlayer } from '../progress/progress'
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
      // Without a login the child stays: the login may have run out, and the stars are still here.
      if (username !== null) {
        const id = loadPlayer()
        if (found.some((child) => child.id === id)) {
          // Sends what could not be sent last time.
          if (id !== undefined) void sync(id)
        } else {
          choose(undefined)
        }
      }
      setStatus('ready')
    } catch {
      setStatus('failed')
    }
  }, [choose])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- it is set when the answer comes
    void refresh()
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
      }}
    >
      {children}
    </PlayersContext>
  )
}
