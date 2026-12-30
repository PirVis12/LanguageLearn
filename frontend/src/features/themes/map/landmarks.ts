import beach from './art/beach.svg?raw'
import bird from './art/bird.svg?raw'
import ring from './art/doodle-ring.svg?raw'
import squiggle from './art/doodle-squiggle.svg?raw'
import star from './art/doodle-star.svg?raw'
import pinkFlower from './art/flower-pink.svg?raw'
import whiteFlower from './art/flower-white.svg?raw'
import yellowFlower from './art/flower-yellow.svg?raw'
import house from './art/house.svg?raw'
import jungle from './art/jungle.svg?raw'
import kovil from './art/kovil.svg?raw'
import market from './art/market.svg?raw'
import palmyra from './art/palmyra.svg?raw'
import paperPlane from './art/paper-plane.svg?raw'
import pencil from './art/pencil.svg?raw'
import type { Track } from '../../../shared/track'

/** The place each theme has on the map. A theme without one gets the jungle. */
const landmarks: Record<string, string> = {
  food: market,
  animals: jungle,
  family: house,
  colours: kovil,
  body: beach,
}

export function landmarkFor(themeId: string) {
  return landmarks[themeId] ?? jungle
}

interface Look {
  /** What grows by the road. */
  plant: string
  /** What flies past. */
  flyer: string
  /** What the ground is covered with. */
  flowers: [string, string, string]
}

/** What makes the maps different, so that nobody needs to see colours to tell them apart. */
export const looks: Record<Track, Look> = {
  read: { plant: palmyra, flyer: bird, flowers: [pinkFlower, whiteFlower, yellowFlower] },
  write: { plant: pencil, flyer: paperPlane, flowers: [squiggle, star, ring] },
}
