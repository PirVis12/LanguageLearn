import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { beforeEach, expect, it, vi } from 'vitest'
import { PlayersProvider } from '../features/players/PlayersProvider'
import { savePlayer, saveResult } from '../features/progress/progress'
import { App } from './App'

const words = ['sun', 'leaf', 'wave'].map((id) => ({
  id,
  tamil: `ta-${id}`,
  latin: `latin-${id}`,
  meaning: { nb: `nb-${id}`, en: `en-${id}` },
  pictureUrl: `/${id}.jpg`,
  hint: null,
  approved: true,
}))
const themes = [
  {
    id: 'food',
    name: { nb: 'Mat', en: 'Food' },
    pictureUrl: '',
    lessons: ['food-1', 'food-2', 'food-3'].map((id) => ({ id, pictureUrl: '' })),
  },
]
const classroom = { id: 1, name: 'Class 1', code: 'ABCDEFGH', pupils: [] }
let answers: Record<string, () => Response>
let changes: string[]

beforeEach(() => {
  changes = []
  answers = {
    '/api/account': () => Response.json({ username: 'teacher' }),
    '/api/children': () => Response.json([{ id: 7, nickname: 'Sunny', animal: 'owl' }]),
    '/api/children/7/results': () => Response.json([]),
    '/api/classrooms': () => Response.json([classroom]),
    '/api/themes': () => Response.json(themes),
    '/api/lessons/food-2': () =>
      Response.json({ id: 'food-2', themeId: 'food', words, earlier: [] }),
  }
  vi.stubGlobal('fetch', (path: string, init?: RequestInit) => {
    if (init?.method) changes.push(`${init.method} ${path}`)
    return Promise.resolve(answers[path]?.() ?? new Response('{}', { status: 404 }))
  })
})

function open(address: string) {
  render(
    <PlayersProvider>
      <MemoryRouter initialEntries={[address]}>
        <App />
      </MemoryRouter>
    </PlayersProvider>,
  )
}

const looking = 'Preview. No stars are saved.'

it('a teacher gets from the classrooms to both maps with every level open, and back', async () => {
  open('/classrooms')
  await userEvent.click(await screen.findByRole('link', { name: 'See it as a child' }))

  // Not "Who is playing?", although the teacher has a child.
  expect(await screen.findByRole('button', { name: 'Food, Lesson 3' })).toBeInTheDocument()
  expect(screen.queryByRole('button', { name: /locked/ })).not.toBeInTheDocument()
  expect(screen.getByText(looking)).toBeInTheDocument()
  expect(screen.getByRole('heading', { level: 1 })).toHaveFocus()

  // Nothing here leads to the real map, where stars would be saved without the teacher knowing.
  expect(screen.getAllByRole('link').map((link) => link.getAttribute('href'))).toEqual([
    '/classrooms',
    '/preview/read',
    '/preview/read',
    '/preview/write',
  ])

  await userEvent.click(screen.getByRole('link', { name: 'Write' }))
  expect(
    await screen.findByRole('heading', { name: 'What do you want to write?' }),
  ).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Food, Lesson 3' })).toBeInTheDocument()
  expect(screen.getByText(looking)).toBeInTheDocument()

  await userEvent.click(screen.getByRole('link', { name: 'To classrooms' }))
  expect(await screen.findByRole('heading', { name: 'My classrooms' })).toBeInTheDocument()
  expect(screen.queryByText(looking)).not.toBeInTheDocument()
})

it('does not show, delete or change the stars of the child who played last', async () => {
  savePlayer(7)
  saveResult('read', 'food-1', 3)
  await vi.waitFor(() => {
    expect(changes).toEqual(['POST /api/children/7/results'])
  })
  answers['/api/children/7/results'] = () =>
    Response.json([{ track: 'read', lessonId: 'food-1', stars: 3, finishedOn: '2026-01-02' }])
  const before = JSON.stringify(localStorage)
  open('/preview/write/lessons/food-2')

  expect(await screen.findByText(looking)).toBeInTheDocument()
  expect(await screen.findByRole('progressbar')).toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'Leave the lesson' }))

  // The elephant stays at the level the teacher looked at.
  expect(await screen.findByRole('button', { name: 'Food, Lesson 2' })).toHaveAttribute(
    'aria-current',
    'step',
  )
  expect(screen.queryByRole('img', { name: '3 of 3 stars' })).not.toBeInTheDocument()
  expect(screen.queryByRole('button', { name: 'Delete my progress' })).not.toBeInTheDocument()
  expect(screen.queryByRole('button', { name: /Sunny/ })).not.toBeInTheDocument()
  expect(changes).toHaveLength(1)
  expect(JSON.stringify(localStorage)).toBe(before)
})

it('the levels are still locked for a child on the account of a teacher', async () => {
  savePlayer(7)
  open('/read')
  expect(await screen.findByRole('button', { name: 'Food, Lesson 2, locked' })).toBeInTheDocument()
  expect(screen.queryByText(looking)).not.toBeInTheDocument()
})

it('is only for accounts with a classroom', async () => {
  answers['/api/classrooms'] = () => Response.json([])
  open('/preview/read')
  expect(await screen.findByText('You have no classrooms yet.')).toBeInTheDocument()
  expect(screen.queryByRole('button', { name: /Lesson/ })).not.toBeInTheDocument()
})

it('needs login', async () => {
  answers['/api/classrooms'] = () => new Response('{}', { status: 401 })
  open('/preview/read')
  expect(await screen.findByText('Log in to see your classrooms.')).toBeInTheDocument()
})
