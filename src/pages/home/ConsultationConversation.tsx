import type { FormEvent, ReactNode, RefObject, WheelEvent } from 'react'
import type { useAnalysisReport } from '../../features/analysis/hooks/useAnalysisReport'
import { STORE_CATEGORIES, STORE_CATEGORY_LABELS, type StoreCategoryCode } from '../../features/consultation/model/consultationOptions'
import type { OperatingHours } from '../../features/consultation/model/operatingHours.types'
import type { TargetCustomerSelection } from '../../features/consultation/model/targetCustomerOptions'
import type { LocationSelection } from '../../features/location/location.types'
import ConsultationSummaryPanel from './ConsultationSummaryPanel'
import LocationSelectionPanel from './LocationSelectionPanel'
import TargetCustomerPanel from './TargetCustomerPanel'
import OperatingHoursPanel from './OperatingHoursPanel'
import * as S from './ConsultationConversation.styles'

const CATEGORY_CONFIRM_INDEX = 4 + STORE_CATEGORIES.length

function DownloadIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 3v11M7.5 10.5 12 15l4.5-4.5M5 20h14" />
    </svg>
  )
}

type TypingView = { displayedText: string; isTyping: boolean; isComplete: boolean }

type ConversationState = {
  submittedPrompt: string
  initialTypewriter: TypingView
  categorySequence: { displayedItems: string[]; activeItemIndex: number; isComplete: boolean }
  selectedCategory: StoreCategoryCode | null
  customCategory: string
  isSelectionConfirmed: boolean
  canConfirmCategory: boolean
  confirmedCategory: StoreCategoryCode | null
  confirmedCategoryLabel: string | undefined
  confirmedLocation: LocationSelection | null
  confirmedTargetCustomer: TargetCustomerSelection | null
  confirmedOperatingHours: OperatingHours | null
  followupTypewriter: TypingView
  locationConfirmationTypewriter: TypingView
  targetCustomerConfirmationTypewriter: TypingView
  operatingHoursConfirmationTypewriter: TypingView
  analysisProgressTypewriter: TypingView
  analysisCompletionTypewriter: TypingView
  isSummaryConfirmed: boolean
  additionalDetails: string
  confirmedAdditionalDetails: string
  isSubmittingAnalysisReport: boolean
  analysisReportSubmissionError: string | null
  analysisProgressStage: ReturnType<typeof useAnalysisReport>['analysisProgressStage']
  hasAnalysisReport: boolean
  accountEmail: string
}

type ConversationActions = {
  handleConversationGutterWheel: (event: WheelEvent<HTMLElement>) => void
  handleCategorySubmit: (event: FormEvent<HTMLFormElement>) => void
  handleCategorySelect: (code: StoreCategoryCode) => void
  setCustomCategory: (value: string) => void
  handleLocationConfirm: (location: LocationSelection) => void
  handleTargetCustomerConfirm: (customer: TargetCustomerSelection) => void
  handleOperatingHoursConfirm: (hours: OperatingHours) => void
  setAdditionalDetails: (details: string) => void
  handleSummaryCategoryChange: (label: string) => void
  handleSummaryLocationChange: (location: LocationSelection) => void
  handleTargetCustomerChange: () => void
  handleOperatingHoursChange: () => void
  handleSummaryConfirm: (privacyConsent: true) => void
  handleLocationAnalysisReportDownload: () => void
}

type ConsultationConversationProps = {
  locationScope: string | null
  state: ConversationState
  actions: ConversationActions
  composer: ReactNode
  conversationMessagesRef: RefObject<HTMLDivElement | null>
}

export function ConsultationConversation({ locationScope, state, actions, composer, conversationMessagesRef }: ConsultationConversationProps) {
  const {
    submittedPrompt,
    initialTypewriter,
    categorySequence,
    selectedCategory,
    customCategory,
    isSelectionConfirmed,
    canConfirmCategory,
    confirmedCategory,
    confirmedCategoryLabel,
    confirmedLocation,
    confirmedTargetCustomer,
    confirmedOperatingHours,
    followupTypewriter,
    locationConfirmationTypewriter,
    targetCustomerConfirmationTypewriter,
    operatingHoursConfirmationTypewriter,
    analysisProgressTypewriter,
    analysisCompletionTypewriter,
    isSummaryConfirmed,
    additionalDetails,
    confirmedAdditionalDetails,
    isSubmittingAnalysisReport,
    analysisReportSubmissionError,
    analysisProgressStage,
    hasAnalysisReport,
    accountEmail,
  } = state
  const {
    handleConversationGutterWheel,
    handleCategorySubmit,
    handleCategorySelect,
    setCustomCategory,
    handleLocationConfirm,
    handleTargetCustomerConfirm,
    handleOperatingHoursConfirm,
    setAdditionalDetails,
    handleSummaryCategoryChange,
    handleSummaryLocationChange,
    handleTargetCustomerChange,
    handleOperatingHoursChange,
    handleSummaryConfirm,
    handleLocationAnalysisReportDownload,
  } = actions

  return (
    <S.ConversationLayout
      aria-live="polite"
      onWheel={handleConversationGutterWheel}
    >
      <S.ConversationMessages ref={conversationMessagesRef}>
        <S.UserMessageRow data-initial-prompt-row="true">
          <S.UserMessageBubble>{submittedPrompt}</S.UserMessageBubble>
        </S.UserMessageRow>

        <S.AssistantMessageRow>
          <S.AssistantAvatar aria-hidden="true">
            <img src="/pingdom-favicon.png" alt="" />
          </S.AssistantAvatar>
          <S.AssistantMessageContent
            data-streaming={
              initialTypewriter.isTyping ||
              (initialTypewriter.isComplete &&
                !categorySequence.isComplete)
            }
          >
            <S.AssistantIntro>
              {initialTypewriter.displayedText ? (
                <>
                  {initialTypewriter.displayedText}
                  {initialTypewriter.isTyping ? (
                    <S.TypingCursor aria-hidden="true" />
                  ) : null}
                </>
              ) : (
                <S.TypingIndicator aria-label="AI가 답변을 작성하고 있습니다">
                  <span />
                  <span />
                  <span />
                </S.TypingIndicator>
              )}
            </S.AssistantIntro>

            {initialTypewriter.isComplete ? (
            <S.CategoryPanel
              data-animated="true"
              data-streaming={!categorySequence.isComplete}
            >
              <S.CategoryPanelHeader>
                <S.CategoryPanelTitle>
                  <span>{categorySequence.displayedItems[0]}</span>
                  {categorySequence.activeItemIndex === 0 ? (
                    <S.TypingCursor aria-hidden="true" />
                  ) : null}
                </S.CategoryPanelTitle>
                <S.StepBadge>
                  {categorySequence.displayedItems[1]}
                  {categorySequence.activeItemIndex === 1 ? (
                    <S.TypingCursor aria-hidden="true" />
                  ) : null}
                </S.StepBadge>
              </S.CategoryPanelHeader>

              <S.CategoryForm onSubmit={handleCategorySubmit}>
                <S.CategoryFieldset
                  disabled={
                    isSelectionConfirmed || !categorySequence.isComplete
                  }
                >
                  <S.CategoryQuestion>
                    {categorySequence.displayedItems[2]}
                    {categorySequence.activeItemIndex === 2 ? (
                      <S.TypingCursor aria-hidden="true" />
                    ) : null}
                  </S.CategoryQuestion>
                  <S.CategoryHelp>
                    {categorySequence.displayedItems[3]}
                    {categorySequence.activeItemIndex === 3 ? (
                      <S.TypingCursor aria-hidden="true" />
                    ) : null}
                  </S.CategoryHelp>

                  <S.CategoryList>
                    {STORE_CATEGORIES.map(({ code }, categoryIndex) => {
                      const isSelected = selectedCategory === code
                      const displayedLabel =
                        categorySequence.displayedItems[categoryIndex + 4]

                      if (!displayedLabel) {
                        return null
                      }

                      return (
                        <S.CategoryOption
                          key={code}
                          type="button"
                          aria-pressed={isSelected}
                          data-selected={isSelected}
                          onClick={() => handleCategorySelect(code)}
                        >
                          <S.SelectionIndicator aria-hidden="true">
                            {isSelected ? '✓' : ''}
                          </S.SelectionIndicator>
                          <S.CategoryTypingText>
                            <span>{displayedLabel}</span>
                            {categorySequence.activeItemIndex ===
                            categoryIndex + 4 ? (
                              <S.TypingCursor aria-hidden="true" />
                            ) : null}
                          </S.CategoryTypingText>
                        </S.CategoryOption>
                      )
                    })}
                  </S.CategoryList>

                  {selectedCategory === 'OTHER' ? (
                    <S.CustomCategoryField>
                      <S.CustomCategoryLabel htmlFor="custom-category">
                        어떤 가게인지 직접 입력해 주세요
                      </S.CustomCategoryLabel>
                      <S.CustomCategoryInput
                        id="custom-category"
                        value={customCategory}
                        onChange={(event) =>
                          setCustomCategory(event.currentTarget.value)
                        }
                        placeholder="예: 반려동물 용품점"
                        maxLength={40}
                        autoFocus
                      />
                    </S.CustomCategoryField>
                  ) : null}
                </S.CategoryFieldset>

                <S.CategoryConfirmButton
                  type="submit"
                  disabled={!canConfirmCategory || isSelectionConfirmed}
                >
                  {isSelectionConfirmed
                    ? '선택 완료'
                    : categorySequence.displayedItems[
                        CATEGORY_CONFIRM_INDEX
                      ]}
                  {!isSelectionConfirmed &&
                  categorySequence.activeItemIndex ===
                    CATEGORY_CONFIRM_INDEX ? (
                    <S.TypingCursor aria-hidden="true" />
                  ) : null}
                </S.CategoryConfirmButton>
              </S.CategoryForm>
            </S.CategoryPanel>
            ) : null}
          </S.AssistantMessageContent>
        </S.AssistantMessageRow>

        {confirmedCategory && confirmedCategoryLabel ? (
          <>
            <S.UserMessageRow>
              <S.UserMessageBubble>
                {confirmedCategoryLabel}
              </S.UserMessageBubble>
            </S.UserMessageRow>
            <S.AssistantMessageRow>
              <S.AssistantAvatar aria-hidden="true">
                <img src="/pingdom-favicon.png" alt="" />
              </S.AssistantAvatar>
              <S.AssistantMessageContent>
                <S.AssistantFollowup
                  role="status"
                  aria-busy={followupTypewriter.isTyping}
                >
                  {followupTypewriter.displayedText ? (
                    <>
                      {followupTypewriter.displayedText}
                      {followupTypewriter.isTyping ? (
                        <S.TypingCursor aria-hidden="true" />
                      ) : null}
                    </>
                  ) : (
                    <S.TypingIndicator aria-label="AI가 답변을 작성하고 있습니다">
                      <span />
                      <span />
                      <span />
                    </S.TypingIndicator>
                  )}
                </S.AssistantFollowup>

                {followupTypewriter.isComplete ? (
                  <LocationSelectionPanel
                    key={locationScope}
                    confirmedLocation={confirmedLocation}
                    onConfirm={handleLocationConfirm}
                  />
                ) : null}
              </S.AssistantMessageContent>
            </S.AssistantMessageRow>
          </>
        ) : null}

        {confirmedLocation && confirmedCategoryLabel ? (
          <>
            <S.UserMessageRow>
              <S.UserMessageBubble>
                {confirmedLocation.displayName}
              </S.UserMessageBubble>
            </S.UserMessageRow>
            <S.AssistantMessageRow>
              <S.AssistantAvatar aria-hidden="true">
                <img src="/pingdom-favicon.png" alt="" />
              </S.AssistantAvatar>
              <S.AssistantMessageContent>
                <S.AssistantFollowup
                  role="status"
                  aria-busy={locationConfirmationTypewriter.isTyping}
                >
                  {locationConfirmationTypewriter.displayedText ? (
                    <>
                      {locationConfirmationTypewriter.displayedText}
                      {locationConfirmationTypewriter.isTyping ? (
                        <S.TypingCursor aria-hidden="true" />
                      ) : null}
                    </>
                  ) : (
                    <S.TypingIndicator aria-label="AI가 답변을 작성하고 있습니다">
                      <span />
                      <span />
                      <span />
                    </S.TypingIndicator>
                  )}
                </S.AssistantFollowup>

                {locationConfirmationTypewriter.isComplete ? (
                  <TargetCustomerPanel
                    confirmedCustomer={confirmedTargetCustomer}
                    onConfirm={handleTargetCustomerConfirm}
                  />
                ) : null}
              </S.AssistantMessageContent>
            </S.AssistantMessageRow>
          </>
        ) : null}

        {confirmedTargetCustomer && confirmedLocation && confirmedCategoryLabel ? (
          <>
            <S.UserMessageRow>
              <S.UserMessageBubble>
                {confirmedTargetCustomer.ageGroups.join(', ')} ·{' '}
                {confirmedTargetCustomer.nationality}
              </S.UserMessageBubble>
            </S.UserMessageRow>
            <S.AssistantMessageRow>
              <S.AssistantAvatar aria-hidden="true">
                <img src="/pingdom-favicon.png" alt="" />
              </S.AssistantAvatar>
              <S.AssistantMessageContent>
                <S.AssistantFollowup
                  role="status"
                  aria-busy={targetCustomerConfirmationTypewriter.isTyping}
                >
                  {targetCustomerConfirmationTypewriter.displayedText ? (
                    <>
                      {targetCustomerConfirmationTypewriter.displayedText}
                      {targetCustomerConfirmationTypewriter.isTyping ? (
                        <S.TypingCursor aria-hidden="true" />
                      ) : null}
                    </>
                  ) : (
                    <S.TypingIndicator aria-label="AI가 답변을 작성하고 있습니다">
                      <span />
                      <span />
                      <span />
                    </S.TypingIndicator>
                  )}
                </S.AssistantFollowup>

                {targetCustomerConfirmationTypewriter.isComplete ? (
                  <OperatingHoursPanel
                    confirmedOperatingHours={confirmedOperatingHours}
                    onConfirm={handleOperatingHoursConfirm}
                  />
                ) : null}
              </S.AssistantMessageContent>
            </S.AssistantMessageRow>
          </>
        ) : null}

        {confirmedOperatingHours && confirmedTargetCustomer && confirmedLocation && confirmedCategoryLabel ? (
          <>
            <S.UserMessageRow>
              <S.UserMessageBubble>
                {confirmedOperatingHours.operatingDays ?? '평일'}{' '}
                {confirmedOperatingHours.startTime} ~{' '}
                {confirmedOperatingHours.endTime}
              </S.UserMessageBubble>
            </S.UserMessageRow>
            <S.AssistantMessageRow>
              <S.AssistantAvatar aria-hidden="true">
                <img src="/pingdom-favicon.png" alt="" />
              </S.AssistantAvatar>
              <S.AssistantMessageContent>
                <S.AssistantFollowup
                  role="status"
                  aria-busy={operatingHoursConfirmationTypewriter.isTyping}
                >
                  {operatingHoursConfirmationTypewriter.displayedText ? (
                    <>
                      {operatingHoursConfirmationTypewriter.displayedText}
                      {operatingHoursConfirmationTypewriter.isTyping ? (
                        <S.TypingCursor aria-hidden="true" />
                      ) : null}
                    </>
                  ) : (
                    <S.TypingIndicator aria-label="AI가 답변을 작성하고 있습니다">
                      <span />
                      <span />
                      <span />
                    </S.TypingIndicator>
                  )}
                </S.AssistantFollowup>

                {operatingHoursConfirmationTypewriter.isComplete ? (
                  <ConsultationSummaryPanel
                    locationScope={locationScope}
                    categoryLabel={confirmedCategoryLabel}
                    location={confirmedLocation}
                    targetCustomer={confirmedTargetCustomer}
                    operatingHours={confirmedOperatingHours}
                    categoryOptions={STORE_CATEGORY_LABELS}
                    additionalDetails={additionalDetails}
                    isConfirmed={isSummaryConfirmed}
                    isSubmitting={isSubmittingAnalysisReport}
                    submissionError={analysisReportSubmissionError}
                    accountEmail={accountEmail}
                    onAdditionalDetailsChange={setAdditionalDetails}
                    onCategoryChange={handleSummaryCategoryChange}
                    onLocationChange={handleSummaryLocationChange}
                    onTargetCustomerChange={handleTargetCustomerChange}
                    onOperatingHoursChange={handleOperatingHoursChange}
                    onConfirm={handleSummaryConfirm}
                  />
                ) : null}
              </S.AssistantMessageContent>
            </S.AssistantMessageRow>
          </>
        ) : null}

        {isSummaryConfirmed ? (
          <>
            <S.UserMessageRow>
              <S.UserMessageBubble>
                입력한 정보가 맞아요.
                {confirmedAdditionalDetails
                  ? `\n기타 요청사항: ${confirmedAdditionalDetails}`
                  : ''}
              </S.UserMessageBubble>
            </S.UserMessageRow>
            {isSubmittingAnalysisReport ? (
              <>
                {analysisProgressStage ? (
                  <S.AssistantMessageRow>
                    <S.AssistantAvatar aria-hidden="true">
                      <img src="/pingdom-favicon.png" alt="" />
                    </S.AssistantAvatar>
                    <S.AssistantMessageContent>
                      {analysisProgressStage === 'initial-loading' ? (
                        <S.TypingIndicator aria-label="분석 요청을 전송하고 있습니다">
                          <span />
                          <span />
                          <span />
                        </S.TypingIndicator>
                      ) : (
                        <S.AssistantFollowup role="status">
                          {analysisProgressTypewriter.displayedText}
                          {analysisProgressTypewriter.isTyping ? (
                            <S.TypingCursor aria-hidden="true" />
                          ) : null}
                        </S.AssistantFollowup>
                      )}
                    </S.AssistantMessageContent>
                  </S.AssistantMessageRow>
                ) : null}
                {analysisProgressStage === 'analysis-loading' ? (
                  <S.AssistantMessageRow>
                    <S.AssistantAvatar aria-hidden="true">
                      <img src="/pingdom-favicon.png" alt="" />
                    </S.AssistantAvatar>
                    <S.AssistantMessageContent>
                      <S.TypingIndicator aria-label="상권 분석을 진행하고 있습니다">
                        <span />
                        <span />
                        <span />
                      </S.TypingIndicator>
                    </S.AssistantMessageContent>
                  </S.AssistantMessageRow>
                ) : null}
              </>
            ) : hasAnalysisReport ? (
              <S.AssistantMessageRow>
                <S.AssistantAvatar aria-hidden="true">
                  <img src="/pingdom-favicon.png" alt="" />
                </S.AssistantAvatar>
                <S.AssistantMessageContent>
                  <S.AssistantFollowup role="status">
                    {analysisCompletionTypewriter.displayedText}
                    {analysisCompletionTypewriter.isTyping ? (
                      <S.TypingCursor aria-hidden="true" />
                    ) : null}
                  </S.AssistantFollowup>
                  {analysisCompletionTypewriter.isComplete ? (
                    <S.AnalysisReportDownloadButton
                      type="button"
                      onClick={handleLocationAnalysisReportDownload}
                    >
                      <DownloadIcon />
                      PDF 보고서 다운로드
                    </S.AnalysisReportDownloadButton>
                  ) : null}
                </S.AssistantMessageContent>
              </S.AssistantMessageRow>
            ) : null}
          </>
        ) : null}

        <S.ConversationEnd />
      </S.ConversationMessages>

      <S.ConversationComposer>
        {composer}
      </S.ConversationComposer>
    </S.ConversationLayout>
  )
}
