import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import type { StoredResult } from '../../shared/api'
import { forgetChild, hasCopy, isWaiting, sendEverything, sync } from './childCopy'
import {
  deleteProgress,
  giveGuestStarsTo,
  hasGuestStars,
  loadProgress,
  savePlayer,
  saveResult,
} from './progress'

const day = new Date('2026-01-02T12:00:00Z')

/** The server as far as the browser can tell. */
let stored: Record<string, StoredResult[]>
let online: boolean
let sent: string[]

beforeEach(async () => {
  stored = {}
  online = true
  sent = []
  document.cookie = 'XSRF-TOKEN=token'
  await forgetChild(1)
  await forgetChild(2)
  vi.stubGlobal('fetch', (path: string, init?: RequestInit) => {
    if (!online) return Promise.reject(new TypeError('offline'))
    const child = /children\/(\d+)\/results/.exec(path)?.[1] ?? ''
    if (init?.method === 'POST') {
      sent.push(init.body as string)
      stored[child] = [...(stored[child] ?? []), ...(JSON.parse(sent.at(-1) ?? '') as [])]
    } else if (init?.method === 'DELETE') {
      stored[child] = []
    } else {
      return Promise.resolve(Response.json(stored[child] ?? []))
    }
    return Promise.resolve(new Response(null, { status: 204 }))
  })
})

afterEach(() => {
  vi.useRealTimers()
})

it('the stars of a child are here at once, and are sent to the account', async () => {
  savePlayer(1)
  saveResult('write', 'food-1', 2, day)

  expect(loadProgress('write')).toEqual({ 'food-1': { stars: 2, finishedOn: '2026-01-02' } })
  expect(loadProgress('read')).toEqual({})
  await sync(1)
  expect(stored['1']).toEqual([
    { track: 'write', lessonId: 'food-1', stars: 2, finishedOn: '2026-01-02' },
  ])
  expect(sent).toHaveLength(1)
})

it('stars that cannot be sent are kept, and are sent later by themselves', async () => {
  vi.useFakeTimers()
  savePlayer(1)
  online = false
  saveResult('read', 'food-1', 3, day)
  await vi.advanceTimersByTimeAsync(0)
  expect(isWaiting(1)).toBe(true)
  expect(loadProgress('read')['food-1']?.stars).toBe(3)
  expect(await sendEverything([1])).toBe(false)

  online = true
  await vi.advanceTimersByTimeAsync(31_000)
  expect(stored['1']).toHaveLength(1)
  expect(isWaiting(1)).toBe(false)
  expect(await sendEverything([1])).toBe(true)
  expect(sent).toHaveLength(1)
})

it('two children who could not save are both tried again, and only they are told', async () => {
  vi.useFakeTimers()
  online = false
  for (const child of [1, 2]) {
    savePlayer(child)
    saveResult('read', 'food-1', 3, day)
    await vi.advanceTimersByTimeAsync(10_000)
  }
  await sync(3)
  expect([1, 2, 3].map(isWaiting)).toEqual([true, true, false])

  online = true
  await vi.advanceTimersByTimeAsync(60_000)
  expect(stored['1']).toHaveLength(1)
  expect(stored['2']).toHaveLength(1)
  expect([1, 2].map(isWaiting)).toEqual([false, false])
})

it('a result that cannot be read does not stop the others', async () => {
  const results = {
    good: { stars: 2, finishedOn: '2026-01-02' },
    late: { stars: 2, finishedOn: 'yesterday' },
    'Not an id': { stars: 2, finishedOn: '2026-01-02' },
  }
  localStorage.setItem('languagelearn.progress', JSON.stringify(results))
  await giveGuestStarsTo(1)

  expect(stored['1']?.map((result) => result.lessonId)).toEqual(['good'])
})

it('stars that were only earned here do not count as knowing all of them', async () => {
  online = false
  saveResult('read', 'food-1', 2, day)
  await giveGuestStarsTo(1)
  expect(hasCopy(1)).toBe(false)

  online = true
  await sync(1)
  expect(hasCopy(1)).toBe(true)
})

it('each child has their own stars, and they are apart from those without an account', async () => {
  saveResult('read', 'food-1', 1, day)
  savePlayer(1)
  saveResult('read', 'food-1', 3, day)
  savePlayer(2)
  expect(loadProgress('read')).toEqual({})

  await sync(1)
  savePlayer(1)
  await deleteProgress()
  expect(loadProgress('read')).toEqual({})
  expect(stored['1']).toEqual([])
  savePlayer(undefined)
  expect(loadProgress('read')['food-1']?.stars).toBe(1)
})

it('nothing is deleted here when the account did not answer', async () => {
  savePlayer(1)
  saveResult('read', 'food-1', 3, day)
  await sync(1)
  online = false

  await expect(deleteProgress()).rejects.toThrow()
  expect(loadProgress('read')['food-1']?.stars).toBe(3)
})

it('stars from before the account are moved to one child, also without an answer', async () => {
  saveResult('read', 'food-1', 2, day)
  saveResult('write', 'food-2', 1, day)
  online = false
  await giveGuestStarsTo(1)

  expect(hasGuestStars()).toBe(false)
  savePlayer(1)
  expect(loadProgress('read')['food-1']?.stars).toBe(2)
  online = true
  await sync(1)
  expect(stored['1']).toHaveLength(2)
})

it('a broken copy is read as empty', () => {
  savePlayer(1)
  localStorage.setItem('languagelearn.child.1', '{"saved":3')
  expect(loadProgress('read')).toEqual({})
  localStorage.setItem('languagelearn.child.1', '{"saved":{"read":7}}')
  expect(loadProgress('read')).toEqual({})
})
