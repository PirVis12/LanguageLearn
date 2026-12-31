import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router'
import { afterEach, expect, it, vi } from 'vitest'
import { LessonPage } from './LessonPage'

afterEach(() => {
  vi.unstubAllGlobals()
})

it('a lesson that cannot be loaded has a way back to the map', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status: 500 })))
  render(
    <MemoryRouter initialEntries={['/read/lessons/food-1']}>
      <Routes>
        <Route path="/read" element={<p>the map</p>} />
        <Route path="/read/lessons/:lessonId" element={<LessonPage track="read" />} />
      </Routes>
    </MemoryRouter>,
  )

  expect(await screen.findByRole('button', { name: 'Try again' })).toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'To the map' }))

  expect(screen.getByText('the map')).toBeInTheDocument()
})

it('an unapproved word is marked in every exercise', async () => {
  const words = ['sun', 'leaf', 'wave'].map((id) => ({
    id,
    tamil: `ta-${id}`,
    latin: `latin-${id}`,
    meaning: { nb: `nb-${id}`, en: `en-${id}` },
    pictureUrl: `/${id}.jpg`,
    hint: null,
    approved: id !== 'leaf',
  }))
  const lesson = { id: 'food-1', themeId: 'food', words, earlier: [] }
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json(lesson)))
  render(
    <MemoryRouter initialEntries={['/write/lessons/food-1']}>
      <Routes>
        <Route path="/write/lessons/:lessonId" element={<LessonPage track="write" />} />
      </Routes>
    </MemoryRouter>,
  )

  // With three words, all of them are used in every question.
  expect(await screen.findByText('Not approved: latin-leaf')).toBeInTheDocument()
})
