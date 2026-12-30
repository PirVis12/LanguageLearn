import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, expect, it, vi } from 'vitest'
import type { Child } from '../../shared/api'
import { addResults } from '../progress/childCopy'
import { loadProgress, savePlayer, saveResult } from '../progress/progress'
import { onEachMap } from '../progress/results'
import { PlayerButton } from './PlayerButton'
import { PlayerGate } from './PlayerGate'
import { PlayersProvider } from './PlayersProvider'

const sunny: Child = { id: 1, nickname: 'Sunny', animal: 'owl' }
const leaf: Child = { id: 2, nickname: 'Leaf', animal: 'cat' }

let username: string | null
let list: Child[]
let sentTo: string[]

beforeEach(() => {
  username = 'parent'
  list = [sunny, leaf]
  sentTo = []
  document.cookie = 'XSRF-TOKEN=token'
  vi.stubGlobal('fetch', (path: string, init?: RequestInit) => {
    if (path === '/api/account') return Promise.resolve(Response.json({ username }))
    if (username === null) return Promise.resolve(new Response(null, { status: 401 }))
    if (path === '/api/children') return Promise.resolve(Response.json(list))
    if (init?.method !== 'POST') return Promise.resolve(Response.json([]))
    sentTo.push(path)
    return Promise.resolve(new Response(null, { status: 204 }))
  })
})

function show() {
  render(
    <PlayersProvider>
      <PlayerGate>
        <p>the map</p>
        <PlayerButton />
      </PlayerGate>
    </PlayersProvider>,
  )
}

/** What the browser tells the other tabs. */
function changeInAnotherTab(child: number | undefined) {
  savePlayer(child)
  window.dispatchEvent(new StorageEvent('storage', { key: 'languagelearn.player' }))
}

it('asks who plays, and lets another child take over', async () => {
  show()
  await userEvent.click(await screen.findByRole('button', { name: 'Sunny' }))
  await userEvent.click(await screen.findByRole('button', { name: 'Sunny is playing. Change' }))

  expect(screen.getByRole('heading', { name: 'Who is playing?' })).toHaveFocus()
})

it('follows when another tab changes the child or logs out', async () => {
  savePlayer(1)
  show()
  await screen.findByRole('button', { name: 'Sunny is playing. Change' })

  changeInAnotherTab(2)
  expect(await screen.findByRole('button', { name: 'Leaf is playing. Change' })).toBeInTheDocument()

  username = null
  changeInAnotherTab(undefined)
  await vi.waitFor(() => {
    expect(screen.queryByText(/Leaf|Sunny/)).not.toBeInTheDocument()
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })
  expect(screen.getByText('the map')).toBeInTheDocument()
})

it('nobody plays on the stars of a child when the login has run out', async () => {
  username = null
  savePlayer(1)
  await addResults(
    1,
    onEachMap(() => ({ a: { stars: 3, finishedOn: '2026-01-02' } })),
  )
  show()
  await screen.findByText('the map')

  expect(loadProgress('read')).toEqual({})
  saveResult('read', 'b', 1)
  // What the child had not sent is still here, and is sent when an adult has logged in.
  expect(localStorage.getItem('languagelearn.child.1')).toContain('2026-01-02')
  username = 'parent'
  window.dispatchEvent(new Event('focus'))
  await vi.waitFor(() => {
    expect(sentTo).toEqual(['/api/children/1/results'])
  })
  expect(await screen.findByRole('heading', { name: 'Who is playing?' })).toBeInTheDocument()
})

it('a child whose stars do not load is not stuck', async () => {
  show()
  const sunnyButton = await screen.findByRole('button', { name: 'Sunny' })
  // Removed in another browser.
  list = [leaf]
  vi.stubGlobal('fetch', (path: string) => {
    if (path === '/api/account') return Promise.resolve(Response.json({ username }))
    if (path === '/api/children') return Promise.resolve(Response.json(list))
    return Promise.resolve(new Response(null, { status: 404 }))
  })
  await userEvent.click(sunnyButton)
  await userEvent.click(await screen.findByRole('button', { name: 'Who is playing?' }))

  expect(await screen.findByRole('button', { name: 'Leaf' })).toBeInTheDocument()
  await vi.waitFor(() => {
    expect(screen.queryByRole('button', { name: 'Sunny' })).not.toBeInTheDocument()
  })
})
