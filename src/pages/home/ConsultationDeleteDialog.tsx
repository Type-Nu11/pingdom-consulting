import { useEffect, useRef } from 'react'
import * as S from './ConsultationDeleteDialog.styles'

type ConsultationDeleteDialogProps = {
  session: { title: string }
  onCancel: () => void
  onConfirm: () => void
}

export function ConsultationDeleteDialog({
  session: sessionPendingDeletion,
  onCancel: cancelSessionDeletion,
  onConfirm: handleSessionDeleteConfirm,
}: ConsultationDeleteDialogProps) {
  const cancelButtonRef = useRef<HTMLButtonElement>(null)
  const confirmButtonRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    function handleDialogKeyDown(event: KeyboardEvent) {
      if (event.defaultPrevented || event.isComposing) return
      if (event.key === 'Escape') {
        event.preventDefault()
        cancelSessionDeletion()
        return
      }
      if (event.key !== 'Tab') return

      const first = cancelButtonRef.current
      const last = confirmButtonRef.current
      const focused = document.activeElement
      if (focused === (event.shiftKey ? first : last) || (focused !== first && focused !== last)) {
        event.preventDefault()
        const target = event.shiftKey ? last : first
        target?.focus()
      }
    }

    document.addEventListener('keydown', handleDialogKeyDown)
    return () => document.removeEventListener('keydown', handleDialogKeyDown)
  }, [cancelSessionDeletion])

  return (
    <S.DeleteDialogBackdrop
      role="presentation"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          cancelSessionDeletion()
        }
      }}
    >
      <S.DeleteDialog
        role="dialog"
        aria-modal="true"
        aria-labelledby="delete-session-title"
        aria-describedby="delete-session-description"
      >
        <S.DeleteDialogTitle id="delete-session-title">
          채팅을 삭제할까요?
        </S.DeleteDialogTitle>
        <S.DeleteDialogDescription id="delete-session-description">
          “{sessionPendingDeletion.title}” 대화와 저장된 정보가 삭제됩니다.
        </S.DeleteDialogDescription>
        <S.DeleteDialogActions>
          <S.DeleteDialogButton
            type="button"
            onClick={() => cancelSessionDeletion()}
            autoFocus
            ref={cancelButtonRef}
          >
            취소
          </S.DeleteDialogButton>
          <S.DeleteDialogButton
            type="button"
            data-danger="true"
            onClick={handleSessionDeleteConfirm}
            ref={confirmButtonRef}
          >
            삭제
          </S.DeleteDialogButton>
        </S.DeleteDialogActions>
      </S.DeleteDialog>
    </S.DeleteDialogBackdrop>
  )
}
