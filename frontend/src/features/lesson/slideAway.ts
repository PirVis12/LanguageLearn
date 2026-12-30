import { wantsLessMotion } from '../../shared/motion'
import page from './LessonPage.module.css'
import styles from './StepLayout.module.css'

/**
 * Lets the question that is shown slide out, while the next one is already there and can be used.
 * What slides is a copy outside the app, which nobody can press and screen readers do not see.
 */
export function slideAway(lesson: HTMLElement | null) {
  const task = lesson?.querySelector('[data-task]')
  if (!task || wantsLessMotion()) return
  const { top, left, width, height } = task.getBoundingClientRect()
  const copy = document.createElement('div')
  copy.className = [page.sizes, styles.leaving].join(' ')
  copy.inert = true
  copy.ariaHidden = 'true'
  Object.assign(copy.style, {
    top: `${top}px`,
    left: `${left}px`,
    width: `${width}px`,
    height: `${height}px`,
  })
  copy.append(task.cloneNode(true))
  copy.addEventListener('animationend', () => {
    copy.remove()
  })
  document.body.append(copy)
}
