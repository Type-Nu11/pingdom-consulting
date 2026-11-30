import { useRef } from 'react'
import { useDialogKeyboard } from '../../shared/ui/useDialogKeyboard'
import { PanelError } from '../../styles/consultationUi'
import * as S from './ConsultationDeleteDialog.styles'

type ConsultationDeleteDialogProps = {
  session: { title: string }
  deletionError: 'read' | 'write' | null
  onCancel: () => void
  onConfirm: () => void
}

export function ConsultationDeleteDialog({
  session: sessionPendingDeletion,
  deletionError,
  onCancel: cancelSessionDeletion,
  onConfirm: handleSessionDeleteConfirm,
}: ConsultationDeleteDialogProps) {
  const dialogRef = useRef<HTMLElement>(null)
  useDialogKeyboard(true, dialogRef, cancelSessionDeletion)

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
            ref={dialogRef}
            tabIndex={-1}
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
        {deletionError ? (
          <PanelError role="alert">
            {deletionError === 'read'
              ? '이력을 불러오지 못해 이 탭에서는 삭제할 수 없습니다.'
              : '삭제 내용을 저장하지 못했습니다. 상담과 PDF는 그대로입니다. 다시 시도해 주세요.'}
          </PanelError>
        ) : null}
        <S.DeleteDialogActions>
          <S.DeleteDialogButton
            type="button"
            onClick={() => cancelSessionDeletion()}
            autoFocus
          >
            취소
          </S.DeleteDialogButton>
          <S.DeleteDialogButton
            type="button"
            data-danger="true"
            onClick={handleSessionDeleteConfirm}
          >
            삭제
          </S.DeleteDialogButton>
        </S.DeleteDialogActions>
      </S.DeleteDialog>
    </S.DeleteDialogBackdrop>
  )
}
