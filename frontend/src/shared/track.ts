/**
 * A way through all the lessons, with its own map, lesson plan and stars. For a new one, add its id
 * here. The type checker then points at everything else it needs.
 */
export const tracks = ['read', 'write'] as const

export type Track = (typeof tracks)[number]

const KEY = 'languagelearn.track'

export function toTrack(id: string | null | undefined): Track | undefined {
  return tracks.find((track) => track === id)
}

/** The map the child used last. */
export function loadTrack(): Track {
  return toTrack(localStorage.getItem(KEY)) ?? 'read'
}

export function saveTrack(track: Track) {
  localStorage.setItem(KEY, track)
}
