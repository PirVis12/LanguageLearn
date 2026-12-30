import styles from './Elephant.module.css'

export const tricks = ['wave', 'flap', 'hop'] as const

export type Trick = (typeof tricks)[number]

/**
 * The mascot with parts that can move. It walks when an element around it has the class `walking`,
 * and does a trick when it gets a new one. It blinks where `--loop` is `running`.
 */
export function Elephant({ trick }: { trick?: Trick | undefined }) {
  return (
    <svg viewBox="0 0 200 180" aria-hidden="true" className={styles.elephant} data-trick={trick}>
      <g stroke="#23302b" strokeWidth="5" strokeLinejoin="round" strokeLinecap="round">
        <Leg x={90} behind second />
        <Leg x={142} behind />
        <ellipse cx="108" cy="100" rx="56" ry="42" fill="#8fb3c4" />
        <Leg x={74} />
        <Leg x={126} second />
        <path
          d="M60 104Q104 74 152 104Q146 134 108 138Q74 134 60 104Z"
          fill="#8fb3c4"
          stroke="none"
        />
        <path d="M162 92q16 6 14 24" fill="none" className={styles.tail} />
        <ellipse cx="102" cy="68" rx="25" ry="31" fill="#f3b8a8" />
        <circle cx="68" cy="66" r="38" fill="#9cc0d0" />
        <g className={styles.trunk}>
          <path d="M38 74q-18 12-18 34 0 16 13 16 11 0 11-11" fill="none" strokeWidth="22" />
          <path
            d="M38 74q-18 12-18 34 0 16 13 16 11 0 11-11"
            fill="none"
            stroke="#9cc0d0"
            strokeWidth="13"
          />
        </g>
        <g className={styles.ear}>
          <ellipse cx="103" cy="66" rx="22" ry="29" fill="#9cc0d0" />
          <ellipse cx="104" cy="68" rx="12" ry="18" fill="#f3b8a8" stroke="none" />
        </g>
        <path d="M52 88q10 9 20 1M60 28q4-14 14-12M68 27q8-9 15-4" fill="none" />
      </g>
      <g className={styles.eye}>
        <circle cx="56" cy="62" r="6" fill="#23302b" />
        <circle cx="58" cy="60" r="2" fill="#fff" />
      </g>
      <circle cx="72" cy="78" r="6" fill="#f08a7b" opacity=".6" />
    </svg>
  )
}

function Leg({
  x,
  behind = false,
  second = false,
}: {
  x: number
  behind?: boolean
  second?: boolean
}) {
  return (
    <g
      className={second ? styles.secondLeg : styles.leg}
      style={{ transformOrigin: `${x}px 118px` }}
    >
      <path d={`M${x} 112V152`} strokeWidth="27" />
      <path d={`M${x} 112V152`} stroke={behind ? '#7fa3b5' : '#8fb3c4'} strokeWidth="17" />
    </g>
  )
}
