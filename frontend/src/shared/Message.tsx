import { Button } from './Button'
import styles from './Message.module.css'

interface Action {
  label: string
  onClick: () => void
}

interface MessageProps {
  text: string
  action?: Action
  /** A second, quieter choice. */
  otherAction?: Action
}

export function Message({ text, action, otherAction }: MessageProps) {
  return (
    <div className={styles.message} role="status">
      <img src="/elephant.svg" alt="" width="160" height="144" />
      <p>{text}</p>
      {action && <Button onClick={action.onClick}>{action.label}</Button>}
      {otherAction && (
        <Button look="quiet" onClick={otherAction.onClick}>
          {otherAction.label}
        </Button>
      )}
    </div>
  )
}
