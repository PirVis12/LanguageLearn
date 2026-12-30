/** As the ref of a heading on a new page, so that screen readers read it and the page starts there. */
export function focusOnMount(heading: HTMLElement | null) {
  heading?.focus()
}
