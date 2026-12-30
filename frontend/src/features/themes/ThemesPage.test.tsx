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
  lessons: [
    { id: 'food-1', pictureUrl: '/one.jpg' },
    { id: 'food-2', pictureUrl: '/two.jpg' },
  ],
}

function show() {
  render(
    <MemoryRouter>
      <ThemesPage track="read" />
    </MemoryRouter>,
  )
}

it('shows the stars from earlier lessons', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json([food])))
  saveResult('read', 'food-1', 2)
  show()

  expect(await screen.findByRole('img', { name: '2 of 3 stars' })).toBeInTheDocument()
  expect(screen.getByRole('status')).toHaveTextContent('Food Lesson 2')
})

it('explains why a lesson is locked, and does not go there', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json([food])))
  show()

  await userEvent.click(await screen.findByRole('button', { name: 'Food, Lesson 2, locked' }))
  expect(screen.getByRole('status')).toHaveTextContent('Get 2 stars in Food, Lesson 1, first.')

  await userEvent.click(screen.getByRole('button', { name: 'OK' }))
  expect(screen.getByRole('status')).toHaveTextContent('Food Lesson 1')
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
