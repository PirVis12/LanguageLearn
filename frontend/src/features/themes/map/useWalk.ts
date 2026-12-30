import { useEffect, useRef } from 'react'
import { pointAt, type MapLayout } from './layout'
import { wantsLessMotion } from '../../../shared/motion'

/** See Elephant.module.css. */
const WALKING = 'walking'

/**
 * Moves an element along the road to a stop, and paints the road behind it. It arrives at once if the
 * device asks for less motion.
 */
export function useWalk(layout: MapLayout, stop: number) {
  const walker = useRef<HTMLDivElement>(null)
  const walked = useRef<SVGPathElement>(null)
  const last = useRef<{ layout: MapLayout; distance: number }>(null)

  useEffect(() => {
    const element = walker.current
    if (!element) return
    const target = layout.distances[stop] ?? 0
    // On a new layout, such as after turning a phone, there is no way to walk from the old place.
    const start = last.current?.layout === layout ? last.current.distance : target
    const way = target - start
    const isNew = last.current?.layout !== layout

    /** Where to scroll to see the elephant on a tall map, which does not fit on the screen. */
    function scrollFor(distance: number) {
      const map = element?.parentElement?.getBoundingClientRect().top ?? 0
      const { y } = pointAt(layout.road, distance)
      return window.scrollY + map + y * layout.scale - window.innerHeight * 0.65
    }
    // The page may be somewhere else when the walk begins. It catches up on the way, without a jump.
    const behind = isNew || layout.wide ? 0 : window.scrollY - scrollFor(start)

    function place(distance: number, facingLeft: boolean, left = 0) {
      if (!element) return
      const { x, y } = pointAt(layout.road, distance)
      element.style.transform = `translate(${x * layout.scale}px, ${y * layout.scale}px) translate(-50%, -88%) scaleX(${facingLeft ? 1 : -1})`
      walked.current?.setAttribute('stroke-dasharray', `${Math.max(0, distance)} 99999`)
      last.current = { layout, distance }
      if (!layout.wide && (isNew || way !== 0)) {
        window.scrollTo(0, scrollFor(distance) + behind * left)
      }
    }

    if (way === 0 || wantsLessMotion()) {
      place(target, false)
      return
    }

    const duration = Math.min(3600, 1100 + Math.abs(way) * 2.4)
    let began: number | undefined
    let facingLeft = false
    let frame = requestAnimationFrame(function move(now) {
      began ??= now
      const time = Math.min(1, (now - began) / duration)
      const eased = time < 0.5 ? 2 * time * time : 1 - (2 - 2 * time) ** 2 / 2
      const distance = start + way * eased
      const ahead = pointAt(layout.road, Math.max(0, distance + Math.sign(way) * 6))
      const turn = ahead.x - pointAt(layout.road, distance).x
      if (Math.abs(turn) > 0.8) facingLeft = turn < 0
      place(distance, facingLeft, 1 - eased)
      if (time < 1) frame = requestAnimationFrame(move)
      else element.classList.remove(WALKING)
    })
    element.classList.add(WALKING)
    return () => {
      cancelAnimationFrame(frame)
      element.classList.remove(WALKING)
    }
  }, [layout, stop])

  return { walker, walked }
}
