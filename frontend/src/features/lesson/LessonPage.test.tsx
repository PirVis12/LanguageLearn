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
