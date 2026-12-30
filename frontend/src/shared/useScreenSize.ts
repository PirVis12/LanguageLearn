import { useEffect, useState } from 'react'

/** The part of the window that a page can use, so without a scroll bar. */
function readSize() {
  return {
    width: document.documentElement.clientWidth || window.innerWidth,
    height: window.innerHeight,
  }
}

export function useScreenSize() {
  const [size, setSize] = useState(readSize)

  useEffect(() => {
    const update = () => {
      const next = readSize()
      setSize((last) => (last.width === next.width && last.height === next.height ? last : next))
    }
    // The scroll bar appears together with the page, so the first size can be too wide.
    const observer = 'ResizeObserver' in window ? new ResizeObserver(update) : undefined
    observer?.observe(document.documentElement)
    window.addEventListener('resize', update)
    return () => {
      observer?.disconnect()
      window.removeEventListener('resize', update)
    }
  }, [])

  return size
}
