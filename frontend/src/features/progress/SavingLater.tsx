import { useSyncExternalStore } from 'react'
import { useLanguage } from '../../shared/language'
import { isWaiting, onSync } from './childCopy'
import { loadPlayer } from './progress'

function isPlayerWaiting() {
  const player = loadPlayer()
  return player !== undefined && isWaiting(player)
}

/** Tells the child that nothing is lost when the stars could not be sent. */
export function SavingLater({ className }: { className?: string | undefined }) {
  const { t } = useLanguage()
  const waiting = useSyncExternalStore(onSync, isPlayerWaiting)
  return (
    <div aria-live="polite" className={className}>
      {waiting && <p>{t.players.savingLater}</p>}
    </div>
  )
}
