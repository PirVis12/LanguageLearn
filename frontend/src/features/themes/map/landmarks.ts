import beach from './art/beach.svg'
import house from './art/house.svg'
import jungle from './art/jungle.svg'
import kovil from './art/kovil.svg'
import market from './art/market.svg'
import palmyra from './art/palmyra.svg'
import pencil from './art/pencil.svg'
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

/** What grows along the road, so that nobody needs to see colours to tell the maps apart. */
export const plants: Record<Track, string> = { read: palmyra, write: pencil }
