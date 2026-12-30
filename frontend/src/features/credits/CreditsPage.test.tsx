import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'
import type { Credit } from '../../shared/api'
import { CreditsPage } from './CreditsPage'

const sun: Credit = {
  wordId: 'sun',
  meaning: { nb: 'nb-sun', en: 'en-sun' },
  pictureUrl: '/sun.jpg',
  source: 'https://example.org/sun',
  author: 'author-sun',
  licence: 'CC BY 4.0',
  licenceUrl: 'https://creativecommons.org/licenses/by/4.0/',
  cropped: true,
}
const leaf: Credit = {
  ...sun,
  wordId: 'leaf',
  meaning: { nb: 'nb-leaf', en: 'en-leaf' },
  author: 'author-leaf',
  licence: 'CC0',
  licenceUrl: null,
  cropped: false,
}

it('credits the author and links to the original and the licence', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json([sun, leaf])))
  render(<CreditsPage />)

  const [first, second] = await screen.findAllByRole('listitem')
  if (!first || !second) throw new Error('Expected two credits')

  expect(first).toHaveTextContent('Photo: author-sun')
  expect(first).toHaveTextContent('Cropped and resized')
  expect(within(first).getByRole('link', { name: 'Original photo: en-sun' })).toHaveAttribute(
    'href',
    sun.source,
  )
  expect(within(first).getByRole('link', { name: 'CC BY 4.0: en-sun' })).toHaveAttribute(
    'href',
    sun.licenceUrl,
  )

  expect(second).toHaveTextContent('CC0')
  expect(second).not.toHaveTextContent('Cropped')
  expect(within(second).getAllByRole('link')).toHaveLength(1)
})

it('can try again when the credits do not load', async () => {
  const fetch = vi
    .fn()
    .mockResolvedValueOnce(new Response(null, { status: 500 }))
    .mockResolvedValueOnce(Response.json([sun]))
  vi.stubGlobal('fetch', fetch)
  render(<CreditsPage />)

  await userEvent.click(await screen.findByRole('button', { name: 'Try again' }))

  expect(await screen.findByText(/author-sun/)).toBeInTheDocument()
})
