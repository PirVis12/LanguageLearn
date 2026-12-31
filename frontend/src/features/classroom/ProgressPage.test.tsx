import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router'
import { beforeEach, expect, it, vi } from 'vitest'
import { ProgressPage } from './ProgressPage'

const pupil = (childId: number, nickname: string, accepted = true) => ({
  childId,
  nickname,
  animal: 'owl',
  accepted,
})
const result = (childId: number, track: string, lessonId: string, stars: number) => ({
  childId,
  track,
  lessonId,
  stars,
})
let answers: Record<string, () => Response>

beforeEach(() => {
  answers = {
    '/api/classrooms': () =>
      Response.json([
        {
          id: 1,
          name: 'Class 1',
          code: 'ABCDEFGH',
          pupils: [pupil(9, 'Wave', false), pupil(7, 'Sunny'), pupil(8, 'Leaf')],
        },
      ]),
    '/api/classrooms/1/results': () =>
      Response.json([
        result(7, 'read', 'one-1', 1),
        result(8, 'read', 'one-1', 1),
        result(7, 'write', 'one-1', 3),
        // A lesson that is hidden now.
        result(7, 'read', 'old-1', 3),
      ]),
    '/api/themes': () =>
      Response.json([
        {
          id: 'one',
          name: { nb: 'En', en: 'One' },
          pictureUrl: '',
          lessons: [
            { id: 'one-1', pictureUrl: '' },
            { id: 'one-2', pictureUrl: '' },
          ],
        },
      ]),
  }
  vi.stubGlobal('fetch', (path: string) =>
    Promise.resolve(answers[path]?.() ?? new Response('{}', { status: 404 })),
  )
})

function open(classroom = '1') {
  render(
    <MemoryRouter initialEntries={[`/classrooms/${classroom}`]}>
      <Routes>
        <Route path="/classrooms/:classroom" element={<ProgressPage />} />
      </Routes>
    </MemoryRouter>,
  )
}

it('shows which level is hard, and the stars of each accepted pupil on both maps', async () => {
  open()
  const level = (await screen.findByText('Hard for many')).closest('li')
  expect(level).toHaveTextContent('One, Lesson 1')
  expect(level).toHaveTextContent('Done: 0. Need practice: 2. Not done: 0.')
  expect(screen.queryByText('Wave')).not.toBeInTheDocument()

  const sunny = screen.getByText('Sunny').closest('details')
  if (!sunny) throw new Error('Sunny is missing')
  expect(sunny).toHaveTextContent('1 of 6 stars')
  await userEvent.click(screen.getByText('Sunny'))
  expect(within(sunny).getByRole('img', { name: '1 of 3 stars' })).toBeInTheDocument()
  expect(within(sunny).getByText('Not done')).toBeInTheDocument()

  await userEvent.click(screen.getByRole('button', { name: 'Write' }))
  expect(sunny).toHaveTextContent('3 of 6 stars')
  expect(screen.queryByText('Hard for many')).not.toBeInTheDocument()
})

it('removes the names when the teacher has logged out in another tab', async () => {
  open()
  await screen.findByText('Sunny')
  answers['/api/classrooms'] = () => new Response('{}', { status: 401 })

  act(() => {
    window.dispatchEvent(new Event('focus'))
  })

  expect(await screen.findByText('Log in to see your classrooms.')).toBeInTheDocument()
  expect(screen.queryByText('Sunny')).not.toBeInTheDocument()
})

it('does not keep the stars on the screen when they may be old', async () => {
  open()
  await screen.findByText('Sunny')
  answers['/api/themes'] = () => new Response('{}', { status: 500 })

  act(() => {
    window.dispatchEvent(new Event('focus'))
  })

  expect(await screen.findByRole('button', { name: 'Try again' })).toBeInTheDocument()
  expect(screen.queryByText('Sunny')).not.toBeInTheDocument()
})

it('says so when there are no lessons', async () => {
  answers['/api/themes'] = () => Response.json([])
  open()
  expect(await screen.findByText(/no lessons|not ready/i)).toBeInTheDocument()
  expect(screen.queryByText('0 of 0 stars')).not.toBeInTheDocument()
})

it.each(['2', 'nope'])('says that classroom %s does not exist', async (id) => {
  open(id)
  expect(await screen.findByText('You do not have this classroom.')).toBeInTheDocument()
})
