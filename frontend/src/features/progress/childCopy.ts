import { ApiError, getResults, removeResults, sendResults } from '../../shared/api'
import { best, fromList, onEachMap, toList, toProgress, type AllMaps } from './results'

/**
 * The stars of a child are stored on the account. The browser has a copy, so that the child never
 * waits, and can go on when the server does not answer. What has not been sent yet is kept apart,
 * and is sent again until it arrives. Only ids are stored here, never a nickname.
 */
interface Copy {
  /** Whether saved has come from the server. Before that, some stars may be missing here. */
  fetched: boolean
  saved: AllMaps
  unsent: AllMaps
}

const PREFIX = 'languagelearn.child.'
const RETRY_AFTER = 30_000

const nothing = () => onEachMap(() => ({}))

/** Whether the browser knows the stars of this child, and not only some that were earned here. */
export function hasCopy(child: number) {
  return read(child).fetched
}

function read(child: number): Copy {
  const stored = parse(localStorage.getItem(PREFIX + String(child)))
  return {
    fetched: stored.fetched === true,
    saved: onEachMap((track) => toProgress(stored.saved?.[track])),
    unsent: onEachMap((track) => toProgress(stored.unsent?.[track])),
  }
}

/** Read as empty if it is broken. The server has the rest. */
function parse(text: string | null) {
  try {
    return (JSON.parse(text ?? 'null') ?? {}) as {
      fetched?: unknown
      saved?: Partial<AllMaps>
      unsent?: Partial<AllMaps>
    }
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
      write(child, { fetched: true, saved, unsent: fromList(rest) })
      setFailed(child, false)
      return true
    } catch (error) {
      const status = error instanceof ApiError ? error.status : undefined
      // Not found: the child was removed, or belongs to another account that is not logged in now.
      setFailed(child, sent.length > 0 && status !== 404)
      // Without a login it is sent when an adult has logged in, see PlayersProvider.
      if (status !== 401) tryLater()
      return false
    }
  })
}

/** The children with stars that could not be sent. */
const failed = new Set<number>()
let timer: ReturnType<typeof setTimeout> | undefined

function tryLater() {
  if (failed.size === 0) return
  timer ??= setTimeout(() => {
    timer = undefined
    for (const child of failed) void sync(child)
  }, RETRY_AFTER)
}

const listeners = new Set<() => void>()

function setFailed(child: number, isFailed: boolean) {
  if (isFailed) failed.add(child)
  else failed.delete(child)
  listeners.forEach((listener) => {
    listener()
  })
}

export function isWaiting(child: number) {
  return failed.has(child)
}

/** Called each time something has been sent, fetched or deleted, or could not be. */
export function onSync(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function deleteResults(child: number) {
  return inOrder(async () => {
    await removeResults(child)
    write(child, { fetched: true, saved: nothing(), unsent: nothing() })
    setFailed(child, false)
  })
}

const hasUnsent = (child: number) => toList(read(child).unsent).length > 0

export function sendUnsent(children: number[]) {
  for (const child of children.filter(hasUnsent)) void sync(child)
}

/** Before logging out. The answer is false if some stars are only in this browser. */
export async function sendEverything(children: number[]) {
  let everything = true
  for (const child of children.filter(hasUnsent)) {
    if (!(await sync(child))) everything = false
  }
  return everything
}

/** Waits for what is being sent, since that would write the copy again. */
export function forgetChild(child: number) {
  return inOrder(() => {
    localStorage.removeItem(PREFIX + String(child))
    setFailed(child, false)
    return Promise.resolve()
  })
}
