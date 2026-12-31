import styles from './ToggleGroup.module.css'

interface ToggleGroupProps<T extends string> {
  label: string
  options: { id: T; name: string; lang?: string }[]
  chosen: T
  onChoose: (id: T) => void
}

/** Buttons where one is always chosen. */
export function ToggleGroup<T extends string>({
  label,
  options,
  chosen,
  onChoose,
}: ToggleGroupProps<T>) {
  return (
    <div role="group" aria-label={label} className={styles.group}>
      {options.map(({ id, name, lang }) => (
        <button
          key={id}
          type="button"
          lang={lang}
          aria-pressed={id === chosen}
          onClick={() => {
            onChoose(id)
          }}
        >
          {name}
        </button>
      ))}
    </div>
  )
}
