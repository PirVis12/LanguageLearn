import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, useLocation } from 'react-router'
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

function Address() {
  return <span data-testid="address">{useLocation().pathname}</span>
}

function show(state?: unknown) {
  render(
    <MemoryRouter initialEntries={[{ pathname: '/read', state }]}>
      <ThemesPage track="read" />
      <Address />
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

it('says that a lesson is new when it has just opened, and starts it at once', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json([food])))
  saveResult('read', 'food-1', 2)
  show({ from: 'food-1', opened: true })

  // It can be pressed at once, although the padlock is still opening on the screen.
  expect(await screen.findByRole('button', { name: 'Food, Lesson 2' })).toBeEnabled()
  expect(screen.getByRole('status')).toHaveTextContent('Food Lesson 2 New lesson!')
  await userEvent.click(screen.getByRole('button', { name: 'Start' }))
  expect(screen.getByTestId('address')).toHaveTextContent('/read/lessons/food-2')
})

it('a lesson that just opened is locked again when the progress is deleted', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json([food])))
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true
  }
  HTMLDialogElement.prototype.close = function () {
    this.open = false
  }
  saveResult('read', 'food-1', 2)
  show({ from: 'food-1', opened: true })
  await screen.findByRole('button', { name: 'Food, Lesson 2' })

  await userEvent.click(screen.getByRole('button', { name: 'Delete my progress' }))
  await userEvent.click(screen.getByRole('button', { name: 'Yes, delete' }))

  const lesson = screen.getByRole('button', { name: 'Food, Lesson 2, locked' })
  expect(lesson.closest('li')).not.toHaveAttribute('data-opening')
})

it('a lesson that was open before is not new', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json([food])))
  saveResult('read', 'food-1', 3)
  show({ from: 'food-1' })

  await screen.findByRole('button', { name: 'Food, Lesson 2' })
  await waitFor(() => {
    expect(screen.getByRole('status')).toHaveTextContent('Food Lesson 2')
  })
  expect(screen.getByRole('status')).not.toHaveTextContent('New')
})

it('remembers that the movement is stopped', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn().mockImplementation(() => Promise.resolve(Response.json([food]))),
  )
  show()
  await userEvent.click(await screen.findByRole('button', { name: 'Stop the movement' }))
  expect(screen.getByRole('button', { name: 'Start the movement' })).toBeInTheDocument()

  cleanup()
  show()
  await userEvent.click(await screen.findByRole('button', { name: 'Start the movement' }))
  expect(screen.getByRole('button', { name: 'Stop the movement' })).toBeInTheDocument()
})
