import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach } from 'vitest'

afterEach(() => {
  cleanup()
  localStorage.clear()
})

// jsdom has no media queries. Asking for reduced motion makes the elephant arrive at once.
window.matchMedia = (query) =>
  Object.assign(new EventTarget(), { matches: true, media: query }) as MediaQueryList

// Nor can it scroll.
window.scrollTo = () => undefined
