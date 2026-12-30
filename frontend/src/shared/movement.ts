const KEY = 'languagelearn.movement'

/** Whether things on the map may move all the time. The device can also ask for less motion. */
export function loadMovement() {
  return localStorage.getItem(KEY) !== 'off'
}

export function saveMovement(on: boolean) {
  localStorage.setItem(KEY, on ? 'on' : 'off')
}
