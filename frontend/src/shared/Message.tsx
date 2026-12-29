import { Button } from './Button'
import styles from './Message.module.css'

interface MessageProps {
  text: string
  action?: { label: string; onClick: () => void }
}

export function Message({ text, action }: MessageProps) {
  return (
    <div className={styles.message} role="status">
      <img src="/elephant.svg" alt="" width="160" height="144" />
      <p>{text}</p>
      {action && <Button onClick={action.onClick}>{action.label}</Button>}
    </div>
  )
}
