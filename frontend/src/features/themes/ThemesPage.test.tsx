import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { expect, it, vi } from 'vitest'
import type { Theme } from '../../shared/api'
import { saveResult } from '../progress/progress'
import { ThemesPage } from './ThemesPage'

const food: Theme = {
  id: 'food',
  name: { nb: 'Mat', en: 'Food' },
  pictureUrl: '/food.jpg',
  lessonIds: ['food-1'],
}

function show() {
  render(
    <MemoryRouter>
      <ThemesPage />
    </MemoryRouter>,
  )
}

it('shows the stars from earlier lessons', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json([food])))
  saveResult('food-1', 2)
  show()

  expect(await screen.findByRole('link', { name: /Lesson 1.*2 of 3 stars/ })).toHaveAttribute(
    'href',
    '/lessons/food-1',
  )
})

it('can try again when the content does not load', async () => {
  const fetch = vi
    .fn()
    .mockResolvedValueOnce(new Response(null, { status: 500 }))
    .mockResolvedValueOnce(Response.json([food]))
  vi.stubGlobal('fetch', fetch)
  show()

  await userEvent.click(await screen.findByRole('button', { name: 'Try again' }))

  expect(await screen.findByRole('heading', { name: 'Food' })).toBeInTheDocument()
})

it('says so when there are no lessons', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json([])))
  show()

  expect(await screen.findByText('There are no lessons here yet.')).toBeInTheDocument()
})
