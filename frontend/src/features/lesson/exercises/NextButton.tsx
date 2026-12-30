import { Button } from '../../../shared/Button'
import { useLanguage } from '../../../shared/language'

interface NextButtonProps {
  /** Before the child has answered. The button is shown anyway, so that its place is known. */
  disabled?: boolean
  onNext: () => void
}

export function NextButton({ disabled = false, onNext }: NextButtonProps) {
  const { t } = useLanguage()
  return (
    <Button
      disabled={disabled}
      onClick={(event) => {
        // The second press of a double click on Check, which was here a moment ago.
        if (event.detail < 2) onNext()
      }}
    >
      {t.next}
    </Button>
  )
}
