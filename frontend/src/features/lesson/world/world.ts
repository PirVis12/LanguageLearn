import { createContext, use } from 'react'
import crab from './art/crab.svg'
import grandmother from './art/grandmother.svg'
import monkey from './art/monkey.svg'
import parrot from './art/parrot.svg'
import peacock from './art/peacock.svg'
import beach from './art/scene-beach.svg'
import garden from './art/scene-garden.svg'
import jungle from './art/scene-jungle.svg'
import kovil from './art/scene-kovil.svg'
import market from './art/scene-market.svg'

/** Where a lesson takes place, and the friend who asks the questions there. */
interface World {
  scene: string
  friend: string
}

const animals: World = { scene: jungle, friend: monkey }

const worlds: Record<string, World> = {
  food: { scene: market, friend: parrot },
  animals,
  family: { scene: garden, friend: grandmother },
  colours: { scene: kovil, friend: peacock },
  body: { scene: beach, friend: crab },
}

/** A theme without a world of its own gets the jungle. */
export function worldFor(themeId: string): World {
  return worlds[themeId] ?? animals
}

export const WorldContext = createContext(animals)

export function useWorld() {
  return use(WorldContext)
}
