import { useEffect, type RefObject } from 'react'

const TAB_STOPS = 'button, input:not([type="hidden"]), textarea, select, a[href], [tabindex]'

export function useDialogKeyboard(
  open: boolean,
  dialogRef: RefObject<HTMLElement | null>,
  onCancel: () => void,
) {
  useEffect(() => {
    if (!open) return

    function handleKey(event: KeyboardEvent) {
      const dialog = dialogRef.current
      if (!dialog || event.defaultPrevented || event.isComposing) return
      if (event.key === 'Escape') {
        event.preventDefault()
        onCancel()
        return
      }
      if (event.key !== 'Tab') return

      const stops = [...dialog.querySelectorAll<HTMLElement>(TAB_STOPS)].filter(
        element => element.tabIndex >= 0 && !element.matches(':disabled') && element.getClientRects().length > 0,
      )
      const first = stops[0]
      const last = stops.at(-1)
      const active = document.activeElement
      if (active === (event.shiftKey ? first : last) || !stops.some(stop => stop === active)) {
        event.preventDefault()
        const target = (event.shiftKey ? last : first) ?? dialog
        target.focus()
      }
    }

    document.addEventListener('keydown', handleKey)
    return () => document.removeEventListener('keydown', handleKey)
  }, [open, dialogRef, onCancel])
}
