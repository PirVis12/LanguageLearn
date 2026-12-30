import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'
import type { Word } from '../../../shared/api'
import { texts } from '../../../shared/texts'
import { lessonPlan } from '../lessonPlan'
import { buildWord } from './buildWord'
import { chooseWord } from './chooseWord'
import { readWord } from './readWord'
import { translate } from './translate'

function word(id: string): Word {
  return {
    id,
    tamil: `ta-${id}`,
    latin: `latin-${id}`,
    meaning: { nb: `nb-${id}`, en: `en-${id}` },
    pictureUrl: `/${id}.jpg`,
    hint: null,
    approved: true,
  }
}

const sun = word('sun')
const options = [word('leaf'), sun, word('wave')]

it('reading: the right picture is accepted', async () => {
  const onNext = vi.fn()
  render(<readWord.View word={sun} options={options} onNext={onNext} />)

  expect(screen.getByText('ta-sun')).toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'en-sun' }))

  expect(screen.getByText(new RegExp(texts.en.praise.join('|')))).toBeInTheDocument()
  expect(document.querySelector('[data-mood]')).toHaveAttribute('data-mood', 'happy')
  await userEvent.click(screen.getByRole('button', { name: 'Next' }))
  expect(onNext).toHaveBeenCalledExactlyOnceWith(true)
})

it('choosing: a wrong word shows the right one, and is reported', async () => {
  const onNext = vi.fn()
  render(<chooseWord.View word={sun} options={options} onNext={onNext} />)

  expect(screen.getByRole('img', { name: 'en-sun' })).toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: /ta-leaf/ }))

  expect(screen.getByText(/Almost! Here is the right answer/)).toBeInTheDocument()
  expect(document.querySelector('[data-mood]')).toHaveAttribute('data-mood', 'kind')
  expect(screen.getByRole('button', { name: /ta-wave/ })).toBeDisabled()
  await userEvent.click(screen.getByRole('button', { name: 'Next' }))
  expect(onNext).toHaveBeenCalledExactlyOnceWith(false)
})

it('building: letters can be taken away again, and the order counts', async () => {
  const onNext = vi.fn()
  const milk = { ...sun, tamil: 'பால்' }
  render(<buildWord.View word={milk} options={[milk]} onNext={onNext} />)
  const [first, second] = ['பா', 'ல்'].map((name) => screen.getByRole('button', { name }))
  if (!first || !second) throw new Error('missing letters')

  expect(screen.getByRole('button', { name: 'Check' })).toBeDisabled()
  await userEvent.click(second)
  await userEvent.click(first)
  expect(screen.getByRole('status')).toHaveTextContent('ல்பா')
  await userEvent.click(second)
  await userEvent.click(second)
  expect(screen.getByRole('status')).toHaveTextContent('பால்')

  await userEvent.click(screen.getByRole('button', { name: 'Check' }))
  await userEvent.click(screen.getByRole('button', { name: 'Next' }))
  expect(onNext).toHaveBeenCalledExactlyOnceWith(true)
})

it('building: extra letters come from the other words', () => {
  render(<buildWord.View word={sun} options={options} onNext={vi.fn()} />)

  expect(screen.getAllByRole('button', { pressed: false })).toHaveLength('ta-sun'.length + 2)
})

it("translating: the options are words in the child's language", async () => {
  const onNext = vi.fn()
  render(<translate.View word={sun} options={options} onNext={onNext} />)

  expect(screen.getAllByRole('button').map((button) => button.textContent)).toEqual([
    'en-leaf',
    'en-sun',
    'en-wave',
  ])
  await userEvent.click(screen.getByRole('button', { name: 'en-sun' }))
  await userEvent.click(screen.getByRole('button', { name: 'Next' }))

  expect(onNext).toHaveBeenCalledExactlyOnceWith(true)
})

it('a hint opens on request, and an unapproved one says so', async () => {
  const hinted = { ...sun, hint: { tamil: 'clue', latin: 'latin-clue', approved: false } }
  render(<translate.View word={hinted} options={options} onNext={vi.fn()} />)

  expect(screen.queryByText('clue')).not.toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'Hint' }))

  expect(screen.getByText('clue')).toBeInTheDocument()
  expect(screen.getByText('latin-clue')).toBeInTheDocument()
  expect(screen.getByText('Not approved')).toBeInTheDocument()
  expect(screen.queryByRole('button', { name: 'Hint' })).not.toBeInTheDocument()
})

it('every exercise in the plan has its own id', () => {
  const ids = lessonPlan.flat().map((exercise) => exercise.id)

  expect(new Set(ids).size).toBe(ids.length)
})
