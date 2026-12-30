/** Whether the device asks for less motion. CSS follows it by itself, but code has to ask. */
export function wantsLessMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}
