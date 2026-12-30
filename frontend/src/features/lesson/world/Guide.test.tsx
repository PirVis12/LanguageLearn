import { render } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { Guide } from './Guide'

afterEach(() => {
  vi.restoreAllMocks()
})

it('the elephant has several ways to celebrate, and only celebrates a right answer', () => {
  const moves = [0, 0.3, 0.6, 0.9].map((random) => {
    vi.spyOn(Math, 'random').mockReturnValue(random)
    const { container } = render(<Guide mood="happy" />)
    return container.querySelector('[data-mood]')?.getAttribute('data-move')
  })
  expect(new Set(moves).size).toBe(4)

  const { container } = render(<Guide mood="kind" />)
  expect(container.querySelector('[data-mood]')).not.toHaveAttribute('data-move')
})
