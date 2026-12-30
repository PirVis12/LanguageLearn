import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { beforeEach, expect, it, vi } from 'vitest'
import type { Word } from '../../shared/api'
import { saveTrack } from '../../shared/track'
import { saveResult } from '../progress/progress'
import { LandingPage } from './LandingPage'

const mango: Word = {
  id: 'mango',
  tamil: 'ta-mango',
  latin: 'latin-mango',
  meaning: { nb: 'nb-mango', en: 'en-mango' },
  pictureUrl: '/mango.jpg',
  hint: null,
  approved: true,
}

/** The API answers with these words in the first Food lesson, and has nothing else. */
function serve(words: Word[]) {
  const lesson = { id: 'food-1', themeId: 'food', words }
  vi.stubGlobal(
    'fetch',
    vi.fn((path: string) =>
      Promise.resolve(
        path === '/api/lessons/food-1'
          ? Response.json(lesson)
          : new Response(null, { status: 404 }),
      ),
    ),
  )
}

function show() {
  render(
    <MemoryRouter>
      <LandingPage />
    </MemoryRouter>,
  )
}

beforeEach(() => {
  serve([mango])
})

it('starts on the reading map the first time', () => {
  show()

  for (const link of screen.getAllByRole('link', { name: 'Start' })) {
    expect(link).toHaveAttribute('href', '/read')
  }
  expect(screen.queryByRole('link', { name: 'Continue' })).not.toBeInTheDocument()
})

it('goes on with the map used last for a child who has played before', () => {
  saveResult('write', 'food-1', 1)
  saveTrack('write')
  show()

  const links = screen.getAllByRole('link', { name: 'Continue' })
  for (const link of links) expect(link).toHaveAttribute('href', '/write')
})

it('shows words from the API', async () => {
  show()

  expect((await screen.findAllByText('ta-mango')).length).toBeGreaterThan(0)
})

it('shows no word that is not approved, and works without them', async () => {
  serve([{ ...mango, approved: false }])
  show()

  // Time for the answers to arrive.
  await userEvent.click(screen.getByRole('button', { name: 'The elephant: see what happens' }))
  expect(fetch).toHaveBeenCalled()
  expect(screen.queryByText('ta-mango')).not.toBeInTheDocument()
  expect(screen.getAllByRole('link', { name: 'Start' })[0]).toBeInTheDocument()
})
