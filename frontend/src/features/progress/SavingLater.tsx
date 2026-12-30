import { useSyncExternalStore } from 'react'
import { useLanguage } from '../../shared/language'
import { isWaiting, onWaitingChange } from './childCopy'

/** Tells the child that nothing is lost when the stars could not be sent. */
export function SavingLater({ className }: { className?: string | undefined }) {
  const { t } = useLanguage()
  const waiting = useSyncExternalStore(onWaitingChange, isWaiting)
  return (
    <div aria-live="polite" className={className}>
      {waiting && <p>{t.players.savingLater}</p>}
    </div>
  )
}
