import { useState } from 'react'

const KEY = 'languagelearn.movement'

/**
 * Whether things may move all the time, and a function to change it. The device can also ask for
 * less motion. A page puts the answer in `--loop`, which such movement uses in CSS.
 */
export function useMovement() {
  const [moving, setMoving] = useState(() => localStorage.getItem(KEY) !== 'off')

  function toggle() {
    setMoving(!moving)
    localStorage.setItem(KEY, moving ? 'off' : 'on')
  }

  return [moving, toggle] as const
}
