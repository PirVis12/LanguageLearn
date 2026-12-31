import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { beforeEach, expect, it, vi } from 'vitest'
import { PlayersContext } from '../players/players'
import { JoinClassroom } from './JoinClassroom'

const server = vi.fn<(path: string, init?: RequestInit) => Promise<Response>>()
const onLoggedOut = vi.fn()

/** With new objects each time, as when the list is loaded again. */
function page() {
  const list = [
    { id: 1, nickname: 'Sunny', animal: 'owl' },
    { id: 2, nickname: 'Leaf', animal: 'cat' },
  ]
  const players = { status: 'ready', list, refresh: vi.fn(), forget: vi.fn() }
  return (
    <MemoryRouter>
      <PlayersContext value={players as never}>
        <JoinClassroom onChange={vi.fn()} onLoggedOut={onLoggedOut} />
      </PlayersContext>
    </MemoryRouter>
  )
}

beforeEach(() => {
  server.mockReset()
  onLoggedOut.mockReset()
  vi.stubGlobal('fetch', server)
})

it('keeps the code and the chosen child when the children are loaded again', async () => {
  let memberships = () => Response.json([])
  server.mockImplementation((path) =>
    Promise.resolve(
      path === '/api/classrooms/find'
        ? Response.json({ classroom: 'Class 1', teacher: 'teacher' })
        : path === '/api/children/classrooms'
          ? memberships()
          : new Response('{}', { status: 401 }),
    ),
  )
  const { rerender } = render(page())
  await userEvent.click(await screen.findByRole('button', { name: 'Join a classroom' }))
  await userEvent.type(screen.getByLabelText('Code'), 'abcd-efgh{Enter}')
  await userEvent.click(await screen.findByRole('radio', { name: 'Leaf' }))

  memberships = () => new Response('{}', { status: 500 })
  rerender(page())
  await screen.findByRole('button', { name: 'Try again' })
  expect(screen.getByRole('radio', { name: 'Leaf' })).toBeChecked()

  await userEvent.click(screen.getByRole('button', { name: 'Join' }))
  expect(server).toHaveBeenLastCalledWith('/api/children/2/classroom', expect.anything())
  // The login had ended.
  expect(onLoggedOut).toHaveBeenCalledOnce()
})
