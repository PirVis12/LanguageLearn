import { createContext, useContext } from 'react'
import type { Track } from '../../shared/track'
import { loadProgress, saveResult } from './progress'
import type { Progress } from './results'

/** Where the maps are, and what happens to the stars. The maps and lessons are the same for all. */
export interface Play {
  /** A teacher who only looks. Every lesson is open, and nothing belongs to a child. */
  looking: boolean
  /** The address of a map. Its lessons are below it. */
  mapPath: (track: Track) => string
  load: (track: Track) => Progress
  save: (track: Track, lessonId: string, stars: number) => void
}

const playing: Play = {
  looking: false,
  mapPath: (track) => `/${track}`,
  load: loadProgress,
  save: saveResult,
}

/** Never reads or saves stars, so that those of the teacher's own children are safe. */
export const lookingOnly: Play = {
  looking: true,
  mapPath: (track) => `/preview/${track}`,
  load: () => ({}),
  save: () => undefined,
}

export const PlayContext = createContext(playing)

export function usePlay() {
  return useContext(PlayContext)
}
