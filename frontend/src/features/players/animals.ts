import crab from '../lesson/world/art/crab.svg'
import monkey from '../lesson/world/art/monkey.svg'
import parrot from '../lesson/world/art/parrot.svg'
import peacock from '../lesson/world/art/peacock.svg'
import cat from './art/cat.svg'
import fish from './art/fish.svg'
import owl from './art/owl.svg'
import turtle from './art/turtle.svg'

/** The same as in ChildService. Each child in a family has a different one. */
export const animals = { parrot, monkey, peacock, crab, turtle, owl, cat, fish }

export type Animal = keyof typeof animals

export const animalNames = Object.keys(animals) as Animal[]
