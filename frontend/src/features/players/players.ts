import { createContext, useContext } from 'react'
import type { Child } from '../../shared/api'

export interface Players {
  /** Failed means that the server did not answer. A child who has played here can still go on. */
  status: 'loading' | 'ready' | 'failed'
  /** The children on the account. Empty without a login. */
  list: Child[]
  /** The child who plays now. */
  player: Child | undefined
  /** Without a child, "Who is playing?" is shown. */
  choose: (child: Child | undefined) => void
  /** Call after logging in or out, and after a change to the children. */
  refresh: () => Promise<void>
  /** After logging out: nobody plays, and no names are left on the screen. */
  forget: () => void
}

export const PlayersContext = createContext<Players>({
  status: 'ready',
  list: [],
  player: undefined,
  choose: () => undefined,
  refresh: () => Promise.resolve(),
  forget: () => undefined,
})

export function usePlayers() {
  return useContext(PlayersContext)
}
