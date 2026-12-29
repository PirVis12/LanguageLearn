import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'
import type { Word } from '../../shared/api'
import { HearStep } from './HearStep'
import { SayStep } from './SayStep'

function word(id: string): Word {
  return {
    id,
    tamil: `ta-${id}`,
    latin: id,
    meaning: { nb: id, en: id },
    pictureUrl: `/${id}.jpg`,
    audioUrl: `/${id}.mp3`,
    approved: true,
  }
}

const sun = word('sun')

it('a wrong answer shows the right one, and is reported', async () => {
  const onNext = vi.fn()
  render(<HearStep word={sun} options={[sun, word('leaf'), word('wave')]} onNext={onNext} />)

  await userEvent.click(screen.getByRole('button', { name: 'leaf' }))

  expect(screen.getByText(/Almost! Here is the right answer/)).toBeInTheDocument()
  expect(screen.getByText('ta-sun')).toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'Next' }))
  expect(onNext).toHaveBeenCalledWith(false)
})

it('the lesson can go on without a microphone', async () => {
  const onNext = vi.fn()
  const user = userEvent.setup()
  // jsdom has no navigator.mediaDevices, just like a browser that cannot record.
  render(<SayStep word={sun} onNext={onNext} />)

  await user.click(screen.getByRole('button', { name: 'Record your voice' }))

  expect(await screen.findByText(/Say the word out loud instead/)).toBeInTheDocument()
  await user.click(screen.getByRole('button', { name: 'Next' }))
  expect(onNext).toHaveBeenCalledWith(true)
})
