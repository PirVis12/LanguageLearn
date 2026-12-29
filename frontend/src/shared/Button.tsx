import type { ButtonHTMLAttributes } from 'react'
import styles from './Button.module.css'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** One main button per screen. */
  look?: 'main' | 'quiet'
}

export function Button({ look = 'main', ...props }: ButtonProps) {
  return <button type="button" {...props} className={styles[look]} />
}
