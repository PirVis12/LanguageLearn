import { tracks, type Track } from '../../shared/track'
import { addResults, deleteResults, progressOf } from './childCopy'
import { best, onEachMap, toProgress, type Progress } from './results'

export const PLAYER = 'languagelearn.player'

/** The child who plays on this device, or undefined when nobody is chosen or there is no account. */
export function loadPlayer(): number | undefined {
  const id = Number(localStorage.getItem(PLAYER))
  return Number.isInteger(id) && id > 0 ? id : undefined
}

export function savePlayer(child: number | undefined) {
  if (child === undefined) localStorage.removeItem(PLAYER)
  else localStorage.setItem(PLAYER, String(child))
}

/** The reading map keeps the key from version 1, so stars from then are not lost. */
function keyFor(track: Track) {
  return track === 'read' ? 'languagelearn.progress' : `languagelearn.progress.${track}`
}

/** What is stored only in this browser, without an account. */
function loadGuest(track: Track): Progress {
  try {
    return toProgress(JSON.parse(localStorage.getItem(keyFor(track)) ?? '{}'))
  } catch {
    return {}
  }
}

export function loadProgress(track: Track): Progress {
  const player = loadPlayer()
  return player === undefined ? loadGuest(track) : progressOf(player)[track]
}

/** Keeps the best result, so that a replay never takes stars away. */
export function saveResult(track: Track, lessonId: string, stars: number, today = new Date()) {
  const result = { [lessonId]: { stars, finishedOn: today.toISOString().slice(0, 10) } }
  const player = loadPlayer()
  if (player === undefined) {
    localStorage.setItem(keyFor(track), JSON.stringify(best(loadGuest(track), result)))
  } else {
    void addResults(
      player,
      onEachMap((other) => (other === track ? result : {})),
    )
  }
}

export function hasProgress() {
  return tracks.some((track) => Object.keys(loadProgress(track)).length > 0)
}

/** On every map, but only for the child who plays. */
export async function deleteProgress() {
  const player = loadPlayer()
  if (player === undefined) deleteGuest()
  else await deleteResults(player)
}

function deleteGuest() {
  for (const track of tracks) localStorage.removeItem(keyFor(track))
}

export function hasGuestStars() {
  return tracks.some((track) => Object.keys(loadGuest(track)).length > 0)
}

/** Moved and not copied, so that the same stars cannot be given to two children. */
export function giveGuestStarsTo(child: number) {
  // Stored in the browser before this returns, so nothing is lost if it cannot be sent.
  const sent = addResults(child, onEachMap(loadGuest))
  deleteGuest()
  return sent
}
