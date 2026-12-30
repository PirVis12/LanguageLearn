import { animals, type Animal } from './animals'

/** Decoration: the nickname or the name of the animal is always next to it. */
export function AnimalPicture({ animal }: { animal: string }) {
  return <img src={animals[animal as Animal]} alt="" />
}
