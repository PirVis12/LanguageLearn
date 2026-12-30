import { createContext, use } from 'react'
import crab from './art/crab.svg?raw'
import grandmother from './art/grandmother.svg?raw'
import monkey from './art/monkey.svg?raw'
import parrot from './art/parrot.svg?raw'
import peacock from './art/peacock.svg?raw'
import beach from './art/scene-beach.svg'
import garden from './art/scene-garden.svg'
import jungle from './art/scene-jungle.svg'
import kovil from './art/scene-kovil.svg'
import market from './art/scene-market.svg'

/** Where a lesson takes place, and the friend who asks the questions there. */
interface World {
  scene: string
  friend: { name: 'parrot' | 'monkey' | 'grandmother' | 'peacock' | 'crab'; svg: string }
}

const animals: World = { scene: jungle, friend: { name: 'monkey', svg: monkey } }

const worlds: Record<string, World> = {
  food: { scene: market, friend: { name: 'parrot', svg: parrot } },
  animals,
  family: { scene: garden, friend: { name: 'grandmother', svg: grandmother } },
  colours: { scene: kovil, friend: { name: 'peacock', svg: peacock } },
  body: { scene: beach, friend: { name: 'crab', svg: crab } },
}

/** A theme without a world of its own gets the jungle. */
export function worldFor(themeId: string): World {
  return worlds[themeId] ?? animals
}

export const WorldContext = createContext(animals)

export function useWorld() {
  return use(WorldContext)
}
