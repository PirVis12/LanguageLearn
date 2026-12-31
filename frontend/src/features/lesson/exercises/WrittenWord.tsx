import { useLayoutEffect, useRef, type RefObject } from 'react'
import { useLanguage } from '../../../shared/language'
import { wantsLessMotion } from '../../../shared/motion'
import styles from './writing.module.css'

interface WrittenWordProps {
  tiles: string[]
  /** Positions in tiles, in the order the child chose them. */
  chosen: number[]
  /** The element with one button for each tile, where the letters come from. */
  tilesBox: RefObject<HTMLElement | null>
  /** After the answer: whether each letter is right. */
  right?: boolean[] | undefined
}

/** The word so far. A letter moves here from its tile, and the others make room for it. */
export function WrittenWord({ tiles, chosen, tilesBox, right }: WrittenWordProps) {
  const { t } = useLanguage()
  const box = useRef<HTMLParagraphElement>(null)
  const places = useRef(new Map<number, DOMRect>())

  useLayoutEffect(() => {
    if (wantsLessMotion()) return
    const letters = Array.from(box.current?.children ?? [])
    // First all measuring, without the movements that are still going on.
    for (const letter of letters) for (const moving of letter.getAnimations()) moving.cancel()
    const now = new Map<number, DOMRect>()
    letters.forEach((letter, i) => {
      const tile = chosen[i]
      if (tile !== undefined) now.set(tile, letter.getBoundingClientRect())
    })
    letters.forEach((letter, i) => {
      const tile = chosen[i] ?? -1
      const to = now.get(tile)
      const from =
        places.current.get(tile) ?? tilesBox.current?.children[tile]?.getBoundingClientRect()
      if (!to || !from) return
      const left = from.left + from.width / 2 - to.left - to.width / 2
      const top = from.top + from.height / 2 - to.top - to.height / 2
      if (Math.abs(left) < 1 && Math.abs(top) < 1) return
      // Not transform, which needs a box for each letter. Then the font could not join them.
      letter.animate(
        [
          { left: `${left}px`, top: `${top}px` },
          { left: 0, top: 0 },
        ],
        { duration: 250, easing: 'ease-out' },
      )
    })
    places.current = now
  }, [chosen, tilesBox])

  return (
    <p ref={box} className={styles.written} lang="ta" role="status">
      {chosen.map((tile, i) => (
        <span
          key={tile}
          {...(right && {
            role: 'img',
            'aria-label': t.letterWas(tiles[tile] ?? '', right[i] === true),
            'data-right': right[i],
          })}
        >
          {tiles[tile]}
        </span>
      ))}
    </p>
  )
}
