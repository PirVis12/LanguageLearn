import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach, beforeEach } from 'vitest'

afterEach(() => {
  cleanup()
  localStorage.clear()
})

// As after the first visit. Without it, the app fetches a token before anything else.
beforeEach(() => {
  document.cookie = 'XSRF-TOKEN=test'
})

// jsdom has no media queries. Asking for reduced motion makes the elephant arrive at once.
window.matchMedia = (query) =>
  Object.assign(new EventTarget(), { matches: true, media: query }) as MediaQueryList

// Nor can it scroll.
window.scrollTo = () => undefined
Element.prototype.scrollIntoView = () => undefined
