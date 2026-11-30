import { useLayoutEffect, useRef, useState, type FormEvent } from 'react'
import { createPortal } from 'react-dom'
import { useDialogKeyboard } from '../../shared/ui/useDialogKeyboard'
import type { LocationSelection } from '../../features/location/location.types'
import type { OperatingHours } from '../../features/consultation/model/operatingHours.types'
import type { TargetCustomerSelection } from '../../features/consultation/model/targetCustomerOptions'
import LocationSelectionPanel from './LocationSelectionPanel'
import * as S from './ConsultationSummaryPanel.styles'

const ADDITIONAL_DETAILS_MAX_LENGTH = 500

type ConsultationSummaryPanelProps = {
  categoryLabel: string
  location: LocationSelection
  targetCustomer: TargetCustomerSelection
  operatingHours: OperatingHours
  categoryOptions: readonly string[]
  additionalDetails: string
  isConfirmed: boolean
  isSubmitting: boolean
  submissionError: string | null
  accountEmail: string
  onAdditionalDetailsChange: (value: string) => void
  onCategoryChange: (categoryLabel: string) => void
  onLocationChange: (location: LocationSelection) => void
  onTargetCustomerChange: () => void
  onOperatingHoursChange: () => void
  onConfirm: (privacyConsent: true) => void
}

export default function ConsultationSummaryPanel({
  categoryLabel,
  location,
  targetCustomer,
  operatingHours,
  categoryOptions,
  additionalDetails,
  isConfirmed,
  isSubmitting,
  submissionError,
  accountEmail,
  onAdditionalDetailsChange,
  onCategoryChange,
  onLocationChange,
  onTargetCustomerChange,
  onOperatingHoursChange,
  onConfirm,
}: ConsultationSummaryPanelProps) {
  const [editingField, setEditingField] = useState<
    'category' | 'location' | null
  >(null)
  const [draftCategory, setDraftCategory] = useState(categoryLabel)
  const [draftCustomCategory, setDraftCustomCategory] = useState('')
  const [isEmailDialogOpen, setIsEmailDialogOpen] = useState(false)
  const [hasPrivacyConsent, setHasPrivacyConsent] = useState(false)
  const canEditLocation = !isConfirmed && !isSubmitting
  const emailDialogRef = useRef<HTMLElement>(null)
  const reportButtonRef = useRef<HTMLButtonElement>(null)
  const summaryPanelRef = useRef<HTMLElement>(null)
  const restoreReportFocus = useRef(false)
  const closeEmailDialog = () => setIsEmailDialogOpen(false)
  useDialogKeyboard(isEmailDialogOpen, emailDialogRef, closeEmailDialog)

  useLayoutEffect(() => {
    if (!isEmailDialogOpen) {
      if (restoreReportFocus.current) {
        restoreReportFocus.current = false
        const trigger = reportButtonRef.current
        const target = trigger?.disabled ? summaryPanelRef.current : trigger
        target?.focus({ preventScroll: true })
      }
      return
    }
    const background = document.getElementById('root')
    const wasInert = background?.inert
    restoreReportFocus.current = true
    // The email dialog is portaled outside the application root.
    if (background) background.inert = true
    return () => {
      if (background) background.inert = wasInert ?? false
    }
  }, [isEmailDialogOpen])

  function openReportDialog() {
    if (!isConfirmed && editingField === null && !isSubmitting) {
      setIsEmailDialogOpen(true)
    }
  }

  function handleEmailSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!accountEmail.trim() || !hasPrivacyConsent) {
      return
    }

    setIsEmailDialogOpen(false)
    onConfirm(true)
  }

  function openCategoryEditor() {
    const isKnownCategory = categoryOptions.includes(categoryLabel)
    setDraftCategory(isKnownCategory ? categoryLabel : '기타')
    setDraftCustomCategory(isKnownCategory ? '' : categoryLabel)
    setEditingField('category')
  }

  function applyCategoryChange() {
    const nextCategory =
      draftCategory === '기타'
        ? draftCustomCategory.trim()
        : draftCategory

    if (!nextCategory) {
      return
    }

    onCategoryChange(nextCategory)
    setEditingField(null)
  }

  return (
    <S.SummaryPanel data-confirmed={isConfirmed} ref={summaryPanelRef} tabIndex={-1}>
      <S.SummaryHeader>
        <S.SummaryTitle>상담 정보 확인</S.SummaryTitle>
        <S.StepBadge>5단계</S.StepBadge>
      </S.SummaryHeader>

      <S.SummaryContent>
        <S.SummaryQuestion>지금까지 알려주신 정보가 맞나요?</S.SummaryQuestion>
        <S.SummaryHelp>
          수정할 내용이 있다면 항목별로 다시 선택해 주세요.
        </S.SummaryHelp>

        <S.SummaryList>
          <S.SummaryItem>
            <S.ItemCopy>
              <span>가게 업종</span>
              <strong>{categoryLabel}</strong>
            </S.ItemCopy>
            <S.EditButton
              type="button"
              onClick={openCategoryEditor}
              disabled={isConfirmed}
            >
              수정
            </S.EditButton>
          </S.SummaryItem>

          {editingField === 'category' ? (
            <S.InlineEditor aria-label="가게 업종 수정">
              <S.CategoryChoices>
                {categoryOptions.map((option) => (
                  <S.CategoryChoice
                    key={option}
                    type="button"
                    data-selected={draftCategory === option}
                    aria-pressed={draftCategory === option}
                    onClick={() => setDraftCategory(option)}
                  >
                    {option}
                  </S.CategoryChoice>
                ))}
              </S.CategoryChoices>

              {draftCategory === '기타' ? (
                <S.CustomCategoryInput
                  value={draftCustomCategory}
                  onChange={(event) =>
                    setDraftCustomCategory(event.currentTarget.value)
                  }
                  placeholder="어떤 가게인지 입력해 주세요"
                  maxLength={40}
                  autoFocus
                />
              ) : null}

              <S.EditorActions>
                <S.CancelButton
                  type="button"
                  onClick={() => setEditingField(null)}
                >
                  취소
                </S.CancelButton>
                <S.ApplyButton
                  type="button"
                  onClick={applyCategoryChange}
                  disabled={
                    draftCategory === '기타' &&
                    draftCustomCategory.trim().length === 0
                  }
                >
                  적용
                </S.ApplyButton>
              </S.EditorActions>
            </S.InlineEditor>
          ) : null}

          <S.SummaryItem>
            <S.ItemCopy>
              <span>희망 장소</span>
              <strong>{location.displayName}</strong>
              <small>{location.roadAddress || location.address}</small>
            </S.ItemCopy>
            <S.EditButton
              type="button"
              onClick={() => setEditingField('location')}
              disabled={!canEditLocation}
            >
              수정
            </S.EditButton>
          </S.SummaryItem>

          <S.SummaryItem>
            <S.ItemCopy>
              <span>주요 고객층 연령대</span>
              <strong>{targetCustomer.ageGroups.join(', ')}</strong>
            </S.ItemCopy>
          </S.SummaryItem>

          <S.SummaryItem>
            <S.ItemCopy>
              <span>주요 고객층 국적</span>
              <strong>{targetCustomer.nationality}</strong>
            </S.ItemCopy>
            <S.EditButton
              type="button"
              onClick={onTargetCustomerChange}
              disabled={isConfirmed}
            >
              수정
            </S.EditButton>
          </S.SummaryItem>

          <S.SummaryItem>
            <S.ItemCopy>
              <span>주요 운영 시간대</span>
              <strong>
                {operatingHours.operatingDays ?? '평일'} {operatingHours.startTime} ~{' '}
                {operatingHours.endTime}
              </strong>
            </S.ItemCopy>
            <S.EditButton
              type="button"
              onClick={onOperatingHoursChange}
              disabled={isConfirmed}
            >
              수정
            </S.EditButton>
          </S.SummaryItem>

          {canEditLocation && editingField === 'location' ? (
            <S.InlineLocationEditor aria-label="희망 장소 수정">
              <LocationSelectionPanel
                confirmedLocation={null}
                initialLocation={location}
                onConfirm={(nextLocation) => {
                  if (!canEditLocation) return
                  onLocationChange(nextLocation)
                  setEditingField(null)
                }}
              />
              <S.EditorActions>
                <S.CancelButton
                  type="button"
                  onClick={() => setEditingField(null)}
                >
                  장소 수정 취소
                </S.CancelButton>
              </S.EditorActions>
            </S.InlineLocationEditor>
          ) : null}
        </S.SummaryList>

        <S.AdditionalField>
          <S.AdditionalLabel htmlFor="consultation-additional-details">
            <span>기타 요청사항</span>
            <small>선택</small>
          </S.AdditionalLabel>
          <S.AdditionalTextarea
            id="consultation-additional-details"
            value={additionalDetails}
            onChange={(event) =>
              onAdditionalDetailsChange(event.currentTarget.value)
            }
            placeholder="예: 주차가 가능한 곳이면 좋겠어요. 평일 저녁 유동인구를 중요하게 보고 싶어요."
            maxLength={ADDITIONAL_DETAILS_MAX_LENGTH}
            disabled={isConfirmed}
          />
          <S.CharacterCount>
            {additionalDetails.length}/{ADDITIONAL_DETAILS_MAX_LENGTH}
          </S.CharacterCount>
        </S.AdditionalField>

        <S.ConfirmButton
          ref={reportButtonRef}
          type="button"
          onClick={openReportDialog}
          disabled={isConfirmed || editingField !== null || isSubmitting}
        >
          {isSubmitting
            ? '상권 분석 중...'
            : isConfirmed
              ? '분석 요청 완료'
              : '이 정보로 분석 요청'}
        </S.ConfirmButton>
        {submissionError ? <S.SubmissionError role="alert">{submissionError}</S.SubmissionError> : null}
      </S.SummaryContent>

      {isEmailDialogOpen
        ? createPortal(
            <S.EmailDialogOverlay>
              <S.EmailDialog
                ref={emailDialogRef}
                tabIndex={-1}
                role="dialog"
                aria-modal="true"
                aria-labelledby="report-email-dialog-title"
                aria-describedby="report-email-dialog-description"
              >
                <S.EmailDialogForm onSubmit={handleEmailSubmit}>
                  <S.EmailDialogTitle id="report-email-dialog-title">
                    보고서 보관 확인
                  </S.EmailDialogTitle>
                  <S.EmailDialogDescription id="report-email-dialog-description">
                    보고서는 로그인 계정의 이메일로 보관됩니다. 이후 같은 계정으로 조회·다운로드할 수 있습니다.
                  </S.EmailDialogDescription>

                  <S.EmailField>
                    <S.EmailLabel htmlFor="location-analysis-report-email">
                      이메일
                    </S.EmailLabel>
                    <S.EmailInput
                      id="location-analysis-report-email"
                      type="email"
                      autoComplete="email"
                      value={accountEmail}
                      readOnly
                      required
                      autoFocus
                    />
                  </S.EmailField>

                  <S.PrivacyConsentLabel>
                    <S.PrivacyConsentInput
                      type="checkbox"
                      checked={hasPrivacyConsent}
                      onChange={(event) =>
                        setHasPrivacyConsent(event.currentTarget.checked)
                      }
                      required
                    />
                    <span>
                      이메일과 분석 조건의 수집·이용 및 보고서 보관에 동의합니다.
                    </span>
                  </S.PrivacyConsentLabel>

                  <S.EmailDialogActions>
                    <S.CancelButton
                      type="button"
                      onClick={closeEmailDialog}
                    >
                      취소
                    </S.CancelButton>
                    <S.EmailSubmitButton
                      type="submit"
                      disabled={
                        isSubmitting || !accountEmail.trim() || !hasPrivacyConsent
                      }
                    >
                      분석 요청하기
                    </S.EmailSubmitButton>
                  </S.EmailDialogActions>
                </S.EmailDialogForm>
              </S.EmailDialog>
            </S.EmailDialogOverlay>,
            document.body,
          )
        : null}
    </S.SummaryPanel>
  )
}
