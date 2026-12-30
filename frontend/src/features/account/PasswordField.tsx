import form from '../../shared/form.module.css'

interface PasswordFieldProps {
  label: string
  value: string
  onChange: (value: string) => void
  /** Tells password managers which one this is. */
  isNew?: boolean
  visible?: boolean
  describedBy?: string | undefined
}

export function PasswordField({
  label,
  value,
  onChange,
  isNew = false,
  visible = false,
  describedBy,
}: PasswordFieldProps) {
  return (
    <label className={form.field}>
      {label}
      <input
        name={isNew ? 'new-password' : 'password'}
        type={visible ? 'text' : 'password'}
        autoComplete={isNew ? 'new-password' : 'current-password'}
        autoCapitalize="none"
        spellCheck={false}
        aria-describedby={describedBy}
        value={value}
        onChange={(event) => {
          onChange(event.target.value)
        }}
      />
    </label>
  )
}
