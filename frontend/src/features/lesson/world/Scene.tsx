import styles from './Scene.module.css'
import { useWorld } from './world'

export function Scene() {
  return <img src={useWorld().scene} alt="" className={styles.scene} />
}
