import { describe, expect, it } from 'vitest'
import type { Word } from '../../shared/api'
import { nextStep, starsFor, startLesson } from './lessonSteps'

function word(id: string, audioUrl: string | null = `/${id}.mp3`): Word {
  return {
    id,
    tamil: id,
    latin: id,
    meaning: { nb: id, en: id },
    pictureUrl: `/${id}.jpg`,
    audioUrl,
    approved: true,
  }
}

const words = ['a', 'b', 'c', 'd', 'e'].map((id) => word(id))

describe('startLesson', () => {
  it('meets and hears each word, then matches and says them all', () => {
    const kinds = startLesson(words).steps.map((step) => step.kind)

    expect(kinds).toEqual([
      ...words.flatMap(() => ['meet', 'hear']),
      ...words.map(() => 'see'),
      ...words.map(() => 'say'),
    ])
  })

  it('offers three different options that include the answer', () => {
    for (const step of startLesson(words).steps) {
      if (step.kind !== 'hear' && step.kind !== 'see') continue
      expect(new Set(step.options.map((option) => option.id)).size).toBe(3)
      expect(step.options).toContain(step.word)
    }
  })

  it('does not ask about sounds that do not exist', () => {
    const { steps } = startLesson([...words.slice(0, 3), word('silent', null)])
    const asked = steps.filter((step) => step.kind === 'hear' || step.kind === 'see')

    expect(asked).toHaveLength(6)
    expect(JSON.stringify(asked)).not.toContain('silent')
  })
})

describe('nextStep', () => {
  it('goes on after a right answer', () => {
    const start = startLesson(words)

    expect(nextStep(start, true)).toEqual({ ...start, index: 1 })
  })

  it('brings a missed question back after two other steps', () => {
    const start = { ...startLesson(words), index: 1 }
    const next = nextStep(start, false)

    expect(next.mistakes).toBe(1)
    expect(next.steps).toHaveLength(start.steps.length + 1)
    expect(next.steps[4]).toBe(start.steps[1])
  })

  it('brings a missed question back even when it was the last step', () => {
    const [, hear] = startLesson(words).steps
    if (!hear) throw new Error('no step')
    const next = nextStep({ steps: [hear], index: 0, mistakes: 0 }, false)

    expect(next.steps[next.index]).toBe(hear)
  })
})

it.each([
  [0, 3],
  [1, 2],
  [2, 2],
  [3, 1],
  [20, 1],
])('%i mistakes give %i stars', (mistakes, stars) => {
  expect(starsFor(mistakes)).toBe(stars)
})
