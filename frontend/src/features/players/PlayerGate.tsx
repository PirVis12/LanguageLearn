import { Fragment, useEffect, useState, type ReactNode } from 'react'
import { useLanguage } from '../../shared/language'
import { Message } from '../../shared/Message'
import { hasCopy, sync } from '../progress/childCopy'
import { usePlayers } from './players'
import { WhoPlays } from './WhoPlays'

/** Shows the map or lesson when it is known who plays, and the stars of that child are here. */
export function PlayerGate({ children }: { children: ReactNode }) {
  const { t } = useLanguage()
  const { status, list, player } = usePlayers()

  if (status === 'loading') return <Message text={t.loading} />
  if (list.length > 0 && !player) return <WhoPlays />
  if (player) {
    return (
      <WithStars key={player.id} child={player.id}>
        {children}
      </WithStars>
    )
  }
  return <Fragment key="guest">{children}</Fragment>
}

/** Only waits the first time a child plays in this browser. */
function WithStars({ child, children }: { child: number; children: ReactNode }) {
  const { t } = useLanguage()
  const [state, setState] = useState(() => (hasCopy(child) ? 'ready' : 'loading'))

  useEffect(() => {
    if (state !== 'loading') return
    let gone = false
    void sync(child).then((arrived) => {
      if (!gone) setState(arrived ? 'ready' : 'failed')
    })
    return () => {
      gone = true
    }
  }, [state, child])

  if (state === 'loading') return <Message text={t.loading} />
  if (state === 'failed') {
    return (
      <Message
        text={t.loadFailed}
        action={{
          label: t.tryAgain,
          onClick: () => {
            setState('loading')
          },
        }}
      />
    )
  }
  return children
}
