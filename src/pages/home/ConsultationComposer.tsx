import type { ChangeEvent, Dispatch, FormEvent, KeyboardEvent, RefObject, SetStateAction } from 'react'
import { CONSULTATION_PROMPT_MAX_LENGTH } from '../../features/consultation/consultationAiApi'
import type { StoreCategoryCode } from '../../features/consultation/model/consultationOptions'
import type { OperatingHours } from '../../features/consultation/model/operatingHours.types'
import type { TargetCustomerSelection } from '../../features/consultation/model/targetCustomerOptions'
import type { LocationSelection } from '../../features/location/location.types'
import { PlusIcon } from './PlusIcon'
import * as S from './ConsultationComposer.styles'

function ArrowUpIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 19V5M6.5 10.5 12 5l5.5 5.5" />
    </svg>
  )
}

function FileIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" />
      <path d="M14 3v5h5" />
    </svg>
  )
}

function ImageIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <circle cx="8.5" cy="9" r="1.5" />
      <path d="m4 17 4.5-4 3.5 3 2.5-2 5.5 5" />
    </svg>
  )
}

const REPORT_COPY = {
  pending: { placeholder: '상권을 분석하고 있어요', hint: '확인한 조건으로 상권을 분석하고 있습니다.' },
  ready: { placeholder: '상권 분석이 완료됐어요', hint: 'PDF 보고서를 다운로드해 주세요.' },
  failed: { placeholder: '분석 요청에 실패했어요', hint: '상담 정보 확인에서 다시 요청해 주세요.' },
  submitted: { placeholder: '분석 요청을 완료했어요', hint: '저장된 PDF가 있으면 다운로드할 수 있습니다.' },
} as const

type ConsultationComposerProps = {
  isLocked: boolean
  lockedPlaceholder: string | undefined
  isTransitioning: boolean
  pendingPrompt: string | null
  prompt: string
  isPromptExpanded: boolean
  isAttachmentMenuOpen: boolean
  promptInputRef: RefObject<HTMLTextAreaElement | null>
  categorySequence: { isComplete: boolean }
  confirmedCategory: StoreCategoryCode | null
  confirmedLocation: LocationSelection | null
  confirmedTargetCustomer: TargetCustomerSelection | null
  confirmedOperatingHours: OperatingHours | null
  reportStatus: keyof typeof REPORT_COPY | null
  handlePromptSubmit: (event: FormEvent<HTMLFormElement>) => void
  handlePromptChange: (event: ChangeEvent<HTMLTextAreaElement>) => void
  handleKeyDown: (event: KeyboardEvent<HTMLTextAreaElement>) => void
  setIsAttachmentMenuOpen: Dispatch<SetStateAction<boolean>>
}

export function ConsultationComposer({
  isLocked,
  lockedPlaceholder,
  isTransitioning,
  pendingPrompt,
  prompt,
  isPromptExpanded,
  isAttachmentMenuOpen,
  promptInputRef,
  categorySequence,
  confirmedCategory,
  confirmedLocation,
  confirmedTargetCustomer,
  confirmedOperatingHours,
  reportStatus,
  handlePromptSubmit,
  handlePromptChange,
  handleKeyDown,
  setIsAttachmentMenuOpen,
}: ConsultationComposerProps) {
  const reportCopy = reportStatus ? REPORT_COPY[reportStatus] : null
  if (isTransitioning && pendingPrompt) {
    return (
      <S.ComposerArea data-transitioning="true">
        <S.TransitionComposerPlaceholder aria-hidden="true" />
      </S.ComposerArea>
    )
  }

  return (
    <S.ComposerArea
      data-conversation={isLocked}
    >
      <S.Form
        onSubmit={handlePromptSubmit}
        data-expanded={isPromptExpanded}
      >
        <S.InputActionWrapper
          onBlur={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget)) {
              setIsAttachmentMenuOpen(false)
            }
          }}
        >
          <S.InputAction
            type="button"
            aria-label="추가 기능"
            aria-haspopup="menu"
            aria-expanded={isAttachmentMenuOpen}
            disabled={isLocked}
            onClick={() => setIsAttachmentMenuOpen((isOpen) => !isOpen)}
          >
            <PlusIcon />
          </S.InputAction>

          {isAttachmentMenuOpen ? (
            <S.AttachmentMenu role="menu" aria-label="추가할 항목 선택">
              <S.AttachmentMenuItem
                type="button"
                role="menuitem"
                onClick={() => setIsAttachmentMenuOpen(false)}
              >
                <S.MenuItemIcon>
                  <FileIcon />
                </S.MenuItemIcon>
                <S.MenuItemText>
                  <strong>파일 첨부</strong>
                  <span>PDF, 문서, 표</span>
                </S.MenuItemText>
              </S.AttachmentMenuItem>
              <S.AttachmentMenuItem
                type="button"
                role="menuitem"
                onClick={() => setIsAttachmentMenuOpen(false)}
              >
                <S.MenuItemIcon>
                  <ImageIcon />
                </S.MenuItemIcon>
                <S.MenuItemText>
                  <strong>사진 첨부</strong>
                  <span>매장 및 상권 이미지</span>
                </S.MenuItemText>
              </S.AttachmentMenuItem>
            </S.AttachmentMenu>
          ) : null}
        </S.InputActionWrapper>

        <S.PromptInput
          ref={promptInputRef}
          rows={1}
          value={prompt}
          disabled={isLocked}
          onChange={handlePromptChange}
          onKeyDown={handleKeyDown}
          placeholder={
            isLocked
              ? reportCopy?.placeholder ?? lockedPlaceholder ?? '먼저 가게 카테고리를 선택해 주세요'
              : '궁금한 상권이나 입지를 물어보세요'
          }
          maxLength={CONSULTATION_PROMPT_MAX_LENGTH}
          aria-label="AI 질문 입력"
        />
        <S.SubmitButton
          type="submit"
          disabled={isLocked || !prompt.trim()}
          aria-label="질문 보내기"
        >
          <ArrowUpIcon />
        </S.SubmitButton>
      </S.Form>
      {isLocked ? (
        <S.ComposerHint>
          {reportCopy?.hint ?? (!categorySequence.isComplete
            ? 'AI가 답변과 선택지를 작성하고 있습니다.'
            : !confirmedCategory
              ? '카테고리를 선택하면 다음 상담 단계로 이어집니다.'
              : !confirmedLocation
                ? '희망 장소를 선택하면 입력 정보를 확인할 수 있습니다.'
                : !confirmedTargetCustomer
                  ? '주요 고객층을 선택하면 입력 정보를 확인할 수 있습니다.'
                  : !confirmedOperatingHours
                    ? '주요 운영 시간을 선택하면 입력 정보를 확인할 수 있습니다.'
                    : '입력한 정보를 확인하면 상권 분석을 준비합니다.')}
        </S.ComposerHint>
      ) : null}
    </S.ComposerArea>
  )
}
