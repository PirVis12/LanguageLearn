import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { beforeEach, expect, it, vi } from 'vitest'
import { ClassroomsPage } from './ClassroomsPage'

const server = vi.fn<(path: string, init?: RequestInit) => Promise<Response>>()
const answer = (status: number) => new Response(status === 204 ? null : '{}', { status })
const room = (...pupils: object[]) =>
  Response.json([{ id: 1, name: 'Class 1', code: 'ABCDEFGH', pupils }])
const sunny = { childId: 7, nickname: 'Sunny', animal: 'owl', accepted: false }

/** Answers in order for each address, and repeats the last one. */
function answers(plan: Record<string, Response[]>) {
  server.mockImplementation((path, init) => {
    const queue = plan[`${init?.method ?? 'GET'} ${path}`] ?? []
    const next = queue.length > 1 ? queue.shift() : queue[0]
    return next ? Promise.resolve(next.clone()) : Promise.reject(new Error(`Unexpected ${path}`))
  })
}

beforeEach(() => {
  server.mockReset()
  vi.stubGlobal('fetch', server)
})

it('does not say that a child is in the classroom when the parent has changed their mind', async () => {
  answers({
    'GET /api/classrooms': [room(sunny), room()],
    'PUT /api/classrooms/1/pupils/7': [answer(404)],
  })
  render(<ClassroomsPage />, { wrapper: MemoryRouter })
  await userEvent.click(await screen.findByRole('button', { name: 'Accept: Sunny' }))

  expect(await screen.findByText('Sunny is not asking to join any more.')).toBeInTheDocument()
  expect(await screen.findByText('No pupils yet.')).toBeInTheDocument()
})

it('removes the nicknames when the teacher has logged out in another tab', async () => {
  answers({ 'GET /api/classrooms': [room(sunny), answer(401)] })
  render(<ClassroomsPage />, { wrapper: MemoryRouter })
  await screen.findByText('Sunny')

  act(() => {
    window.dispatchEvent(new Event('focus'))
  })

  expect(await screen.findByText('Log in to see your classrooms.')).toBeInTheDocument()
  expect(screen.queryByText('Sunny')).not.toBeInTheDocument()
})

it('an error in the background does not take an open form away', async () => {
  answers({ 'GET /api/classrooms': [room(), answer(500)] })
  render(<ClassroomsPage />, { wrapper: MemoryRouter })
  await userEvent.click(await screen.findByRole('button', { name: 'Create a classroom' }))
  await userEvent.type(screen.getByLabelText('Name of the classroom'), 'Class 2')

  act(() => {
    window.dispatchEvent(new Event('focus'))
  })
  await waitFor(() => {
    expect(server).toHaveBeenCalledTimes(2)
  })

  expect(screen.getByLabelText('Name of the classroom')).toHaveValue('Class 2')
  expect(screen.getByLabelText('Name of the classroom')).toHaveFocus()
})

it('shows the first answer when a later one in the background fails', async () => {
  let answerFirst: ((response: Response) => void) | undefined
  server.mockReturnValueOnce(
    new Promise((resolve) => {
      answerFirst = resolve
    }),
  )
  server.mockResolvedValueOnce(answer(500))
  render(<ClassroomsPage />, { wrapper: MemoryRouter })
  await act(async () => {
    window.dispatchEvent(new Event('focus'))
    await Promise.resolve()
  })

  act(() => {
    answerFirst?.(room(sunny))
  })
  expect(await screen.findByText('Sunny')).toBeInTheDocument()
})

it('a classroom is not created twice when only the list fails', async () => {
  answers({
    'GET /api/classrooms': [room(), answer(500), room()],
    'POST /api/classrooms': [answer(201)],
  })
  render(<ClassroomsPage />, { wrapper: MemoryRouter })
  await userEvent.click(await screen.findByRole('button', { name: 'Create a classroom' }))
  await userEvent.type(screen.getByLabelText('Name of the classroom'), 'Class 2{Enter}')

  expect(await screen.findByText('The classroom has been created.')).toBeInTheDocument()
  await userEvent.click(await screen.findByRole('button', { name: 'Try again' }))
  expect(await screen.findByText('Class 1')).toBeInTheDocument()
  expect(server.mock.calls.filter(([, init]) => init?.method === 'POST')).toHaveLength(1)
})
