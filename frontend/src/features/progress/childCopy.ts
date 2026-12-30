import { getResults, removeResults, sendResults } from '../../shared/api'
import { best, fromList, onEachMap, toList, toProgress, type AllMaps } from './results'

/**
 * The stars of a child are stored on the account. The browser has a copy, so that the child never
 * waits, and can go on when the server does not answer. What has not been sent yet is kept apart,
 * and is sent again until it arrives. Only ids are stored here, never a nickname.
 */
interface Copy {
  saved: AllMaps
  unsent: AllMaps
}

const PREFIX = 'languagelearn.child.'
const RETRY_AFTER = 30_000

const nothing = () => onEachMap(() => ({}))

export function hasCopy(child: number) {
  return localStorage.getItem(PREFIX + String(child)) !== null
}

function read(child: number): Copy {
  const stored = parse(localStorage.getItem(PREFIX + String(child)))
  return {
    saved: onEachMap((track) => toProgress(stored.saved?.[track])),
    unsent: onEachMap((track) => toProgress(stored.unsent?.[track])),
  }
}

/** Read as empty if it is broken. The server has the rest. */
function parse(text: string | null) {
  try {
    return (JSON.parse(text ?? 'null') ?? {}) as Partial<Record<keyof Copy, Partial<AllMaps>>>
  } catch {
    return {}
  }
}

function write(child: number, copy: Copy) {
  localStorage.setItem(PREFIX + String(child), JSON.stringify(copy))
}

export function progressOf(child: number): AllMaps {
  const { saved, unsent } = read(child)
  return onEachMap((track) => best(saved[track], unsent[track]))
}

/** Stored here at once, and sent afterwards. */
export function addResults(child: number, results: AllMaps) {
  const copy = read(child)
  write(child, {
    ...copy,
    unsent: onEachMap((track) => best(copy.unsent[track], results[track])),
  })
  return sync(child)
}

/** One thing at a time, so that nothing is sent while the progress is being deleted. */
let last: Promise<unknown> = Promise.resolve()

function inOrder<T>(task: () => Promise<T>): Promise<T> {
  const result = last.then(task)
  last = result.catch(() => undefined)
  return result
}

/** Sends what is new, and gets what is stored. The answer is false if that failed. */
export function sync(child: number): Promise<boolean> {
  return inOrder(async () => {
    const sent = toList(read(child).unsent)
    try {
      if (sent.length > 0) await sendResults(child, sent)
      const saved = fromList(await getResults(child))
      // The child can have finished another lesson in the meantime.
      const arrived = new Set(sent.map((result) => JSON.stringify(result)))
      const rest = toList(read(child).unsent).filter(
        (result) => !arrived.has(JSON.stringify(result)),
      )
      write(child, { saved, unsent: fromList(rest) })
      setWaiting(false)
      return true
    } catch {
      if (sent.length > 0) {
        setWaiting(true)
        tryLater(child)
      }
      return false
    }
  })
}

let timer: ReturnType<typeof setTimeout> | undefined

function tryLater(child: number) {
  clearTimeout(timer)
  timer = setTimeout(() => {
    if (hasCopy(child)) void sync(child)
  }, RETRY_AFTER)
}

/** Whether there are stars that could not be sent. For useSyncExternalStore. */
let waiting = false
const listeners = new Set<() => void>()

function setWaiting(next: boolean) {
  waiting = next
  listeners.forEach((listener) => {
    listener()
  })
}

export const isWaiting = () => waiting

export function onWaitingChange(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function deleteResults(child: number) {
  return inOrder(async () => {
    await removeResults(child)
    write(child, { saved: nothing(), unsent: nothing() })
    setWaiting(false)
  })
}

function childrenHere() {
  return Object.keys(localStorage)
    .filter((key) => key.startsWith(PREFIX))
    .map((key) => Number(key.slice(PREFIX.length)))
}

/** Before logging out. The answer is false if some stars are only in this browser. */
export async function sendEverything() {
  let everything = true
  for (const child of childrenHere()) {
    if (toList(read(child).unsent).length > 0 && !(await sync(child))) everything = false
  }
  return everything
}

/** Waits for what is being sent, since that would write the copy again. */
export function forgetChild(child: number) {
  return inOrder(() => {
    localStorage.removeItem(PREFIX + String(child))
    setWaiting(false)
    return Promise.resolve()
  })
}

export async function forgetChildren() {
  for (const child of childrenHere()) await forgetChild(child)
}
