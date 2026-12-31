import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'
import type { Word } from '../../../shared/api'
import { texts } from '../../../shared/texts'
import { buildWord } from './buildWord'
import { chooseWord } from './chooseWord'
import { matchPairs } from './matchPairs'
import { readWord } from './readWord'
import { rememberWord } from './rememberWord'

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

it('remembering: no Latin spelling, and it shows which letters were right', async () => {
  const onNext = vi.fn()
  const abc = { ...sun, tamil: 'abc' }
  render(<rememberWord.View word={abc} options={[abc, word('x')]} onNext={onNext} />)
  const press = (name: string) => userEvent.click(screen.getByRole('button', { name }))

  expect(screen.queryByText(/latin-sun/)).not.toBeInTheDocument()
  await press('Remove the last letter')
  await press('a')
  await press('c')
  await press('Remove the last letter')
  expect(screen.getByRole('status')).toHaveTextContent(/^a$/)
  await press('t')
  await press('c')
  await press('Check')

  expect(screen.getAllByRole('img', { name: /: (right|wrong)$/ }).map((e) => e.ariaLabel)).toEqual([
    'a: right',
    't: wrong',
    'c: right',
  ])
  expect(screen.getByText(/latin-sun/)).toBeInTheDocument()
  await press('Next')
  expect(onNext).toHaveBeenCalledExactlyOnceWith(false)
})

it('pairs: a wrong try can be put right, and is reported', async () => {
  const onNext = vi.fn()
  render(<matchPairs.View word={sun} options={options} onNext={onNext} />)
  const tamil = (id: string) => screen.getByRole('button', { name: new RegExp(`ta-${id}`) })
  const picture = (id: string) => screen.getByRole('button', { name: new RegExp(`en-${id}`) })
  const next = screen.getByRole('button', { name: 'Next' })

  await userEvent.click(tamil('sun'))
  await userEvent.click(picture('leaf'))
  expect(screen.getByRole('status')).toHaveTextContent(
    'Almost! latin-leaf means en-leaf. Try another one.',
  )
  expect(picture('leaf')).toHaveTextContent('✗')
  const said = screen.getByRole('status').firstChild
  await userEvent.click(picture('leaf'))
  // The same mistake again is told again.
  expect(screen.getByRole('status').firstChild).not.toBe(said)
  // The word is still chosen.
  expect(tamil('sun')).toHaveAttribute('aria-pressed', 'true')
  await userEvent.click(picture('sun'))
  expect(screen.getByRole('status')).toHaveTextContent('Right! latin-sun means en-sun.')
  expect(tamil('sun')).toHaveAttribute('aria-disabled', 'true')

  // Also from the picture to the word, and after changing one's mind.
  await userEvent.click(picture('leaf'))
  await userEvent.click(picture('wave'))
  await userEvent.click(tamil('wave'))
  expect(next).toBeDisabled()
  await userEvent.click(tamil('leaf'))
  await userEvent.click(picture('leaf'))

  expect(screen.getByText('You found all the pairs.')).toBeInTheDocument()
  await userEvent.click(next)
  expect(onNext).toHaveBeenCalledExactlyOnceWith(false)
})

it('a hint opens on request, and an unapproved one says so', async () => {
  const hinted = { ...sun, hint: { tamil: 'clue', latin: 'latin-clue', approved: false } }
  render(<readWord.View word={hinted} options={options} onNext={vi.fn()} />)

  expect(screen.queryByText('clue')).not.toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'Hint' }))

  expect(screen.getByText('clue')).toBeInTheDocument()
  expect(screen.getByText('latin-clue')).toBeInTheDocument()
  expect(screen.getByText('Not approved')).toBeInTheDocument()
  expect(screen.queryByRole('button', { name: 'Hint' })).not.toBeInTheDocument()
})
