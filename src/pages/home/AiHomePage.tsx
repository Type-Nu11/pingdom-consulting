import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
  type KeyboardEvent,
  type WheelEvent as ReactWheelEvent,
} from 'react'
import { useNavigate } from 'react-router-dom'
import { logout } from '../../features/auth/authApi'
import type { AuthSession } from '../../features/auth/authSession'
import { useAnalysisReport } from '../../features/analysis/hooks/useAnalysisReport'
import type { LocationSelection } from '../../features/location/location.types'
import type { OperatingHours } from '../../features/consultation/model/operatingHours.types'
import type { TargetCustomerSelection } from '../../features/consultation/model/targetCustomerOptions'
import type { ConsultationSession } from '../../features/consultation/model/consultation.types'
import { formatTargetCustomerGroup } from '../../features/consultation/model/consultationHistory'
import { useConsultationHistory } from '../../features/consultation/hooks/useConsultationHistory'
import { useConsultationFlow } from '../../features/consultation/hooks/useConsultationFlow'
import { useConsultationIntro } from '../../features/consultation/hooks/useConsultationIntro'
import { useTypewriter } from '../../features/consultation/hooks/useTypewriter'
import { useCategorySequence } from '../../features/consultation/hooks/useCategorySequence'
import { useConversationTransition } from '../../features/consultation/hooks/useConversationTransition'
import { ConsultationSidebar } from './ConsultationSidebar'
import { ConsultationDeleteDialog } from './ConsultationDeleteDialog'
import { ConsultingLayout } from './ConsultingLayout'
import { ConsultationComposer } from './ConsultationComposer'
import { ConsultationConversation } from './ConsultationConversation'
import { ConsultationStart } from './ConsultationStart'
import { ConsultationStorageFeedback } from './ConsultationStorageFeedback'

const ASSISTANT_RESPONSE_LOADING_DELAY = 1500
function AiHomePage({ user }: { user: AuthSession['user'] }) {
  const navigate = useNavigate()
  const [isRestoredSession, setIsRestoredSession] = useState(false)
  const [prompt, setPrompt] = useState('')
  const [pendingPrompt, setPendingPrompt] = useState<string | null>(null)
  const [submittedPrompt, setSubmittedPrompt] = useState<string | null>(null)
  const [assistantMessage, setAssistantMessage] = useState<string | null>(null)
  const [isAttachmentMenuOpen, setIsAttachmentMenuOpen] = useState(false)
  const [isPromptExpanded, setIsPromptExpanded] = useState(false)
  const {
    selectedCategory, confirmedCategory, customCategory, confirmedCustomCategory,
    confirmedLocation, confirmedTargetCustomer, confirmedOperatingHours,
    additionalDetails, confirmedAdditionalDetails, isSummaryConfirmed,
    confirmedCategoryLabel, isSelectionConfirmed, canConfirmCategory,
    setCustomCategory, setAdditionalDetails, resetFlow, restoreFlow,
    selectCategory: handleCategorySelect, confirmCategory, confirmLocation,
    confirmTargetCustomer, editTargetCustomer, changeSummaryCategory,
    changeSummaryLocation, confirmOperatingHours, editOperatingHours,
    confirmSummary, clearSummaryConfirmation,
  } = useConsultationFlow()
  const promptInputRef = useRef<HTMLTextAreaElement>(null)
  const promptHeightRef = useRef(44)
  const promptLengthRef = useRef(0)
  const conversationMessagesRef = useRef<HTMLDivElement>(null)
  const newChatButtonRef = useRef<HTMLButtonElement>(null)
  const chatMainRef = useRef<HTMLElement>(null)
  const deletionFocusRef = useRef<{ trigger: HTMLButtonElement | null } | null>(null)

  const {
    sessions, activeSessionId, pinnedSessions, unpinnedSessions, openSessionMenuId, readFailed, writeFailed,
    editingSessionId, editingSessionTitle, setEditingSessionTitle, sessionPendingDeletion, deletionError,
    beginSession, startNewConsultation, selectSession: handleSessionSelect, toggleSessionMenu,
    startSessionRename, cancelSessionRename, submitSessionRename, pinSession, requestSessionDeletion,
    cancelSessionDeletion, confirmSessionDeletion: handleSessionDeleteConfirm,
  } = useConsultationHistory({
    userId: user.id,
    draft: {
      pendingPrompt, submittedPrompt, assistantMessage, selectedCategory, confirmedCategory,
      customCategory, confirmedCustomCategory, confirmedLocation, confirmedTargetCustomer,
      confirmedOperatingHours, additionalDetails, confirmedAdditionalDetails, isSummaryConfirmed,
    },
    onRestore: restoreSession,
    onReset: resetConsulting,
    onDeleteReport: removeSessionReport,
  })

  useLayoutEffect(function restoreDeletionFocus() {
    if (sessionPendingDeletion || !deletionFocusRef.current) return
    const { trigger } = deletionFocusRef.current
    deletionFocusRef.current = null

    for (const target of [trigger, newChatButtonRef.current, chatMainRef.current]) {
      if (!target?.isConnected || target.getClientRects().length === 0) continue
      target.focus({ preventScroll: true })
      if (document.activeElement === target) break
    }
  }, [sessionPendingDeletion])

  function openSessionDeletion(sessionId: string, trigger: HTMLButtonElement | null) {
    deletionFocusRef.current = { trigger }
    requestSessionDeletion(sessionId)
  }

  const {
    isSubmittingAnalysisReport, analysisReportSubmissionError, locationAnalysisReport,
    reportStorageIssue, reportDeletionFailed,
    analysisProgressStage, cancelAnalysisReport, clearAnalysisProgressMessageTimer,
    resetAnalysisReportState, clearAnalysisReportError, scheduleAnalysisLoading,
    submitAnalysisReport, deleteReport, downloadAnalysisReport,
  } = useAnalysisReport({
    userId: user.id,
    activeSessionId,
    initialLoadingDelay: ASSISTANT_RESPONSE_LOADING_DELAY,
  })

  const isCollectingCategory = submittedPrompt !== null
  const isTransitioningToConversation =
    pendingPrompt !== null && submittedPrompt === null
  const followupMessage = confirmedCategoryLabel
    ? '좋아요. 선택한 업종에 맞는 입지를 찾기 위해 희망 지역을 알려주세요.'
    : null
  const locationConfirmationMessage =
    confirmedCategoryLabel && confirmedLocation
      ? '좋아요. 이 입지에서 가장 먼저 만나고 싶은 주요 고객층을 선택해 주세요.'
      : null
  const targetCustomerConfirmationMessage =
    confirmedTargetCustomer
      ? '좋아요. 주요 운영 시간대를 설정해 주세요.'
      : null
  const operatingHoursConfirmationMessage =
    confirmedOperatingHours
      ? '좋아요. 지금까지 알려주신 정보가 맞는지 확인해 주세요.'
      : null
  const analysisProgressMessage =
    analysisProgressStage === 'message' ||
    analysisProgressStage === 'analysis-loading'
      ? '분석 요청이 전송되었습니다. 상권을 분석하고 있습니다.'
      : null
  const analysisCompletionMessage = locationAnalysisReport
    ? '상권 분석이 완료되었습니다. PDF 보고서를 다운로드해 주세요.'
    : null
  const initialTypewriter = useTypewriter(
    assistantMessage,
    520,
    24,
    isRestoredSession,
  )
  const followupTypewriter = useTypewriter(
    followupMessage,
    ASSISTANT_RESPONSE_LOADING_DELAY,
    28,
    isRestoredSession,
  )
  const locationConfirmationTypewriter = useTypewriter(
    locationConfirmationMessage,
    ASSISTANT_RESPONSE_LOADING_DELAY,
    28,
    isRestoredSession,
  )
  const targetCustomerConfirmationTypewriter = useTypewriter(
    targetCustomerConfirmationMessage,
    ASSISTANT_RESPONSE_LOADING_DELAY,
    28,
    isRestoredSession,
  )
  const operatingHoursConfirmationTypewriter = useTypewriter(
    operatingHoursConfirmationMessage,
    ASSISTANT_RESPONSE_LOADING_DELAY,
    28,
    isRestoredSession,
  )
  const analysisProgressTypewriter = useTypewriter(
    analysisProgressMessage,
    0,
    44,
  )
  const analysisCompletionTypewriter = useTypewriter(
    analysisCompletionMessage,
    0,
    26,
    isRestoredSession,
  )
  const categorySequence = useCategorySequence(
    initialTypewriter.isComplete,
    isRestoredSession,
  )
  useConversationTransition(pendingPrompt, setSubmittedPrompt, setPendingPrompt)

  const { cancelIntro } = useConsultationIntro({
    submittedPrompt,
    assistantMessage,
    setAssistantMessage,
  })

  useLayoutEffect(() => {
    const input = promptInputRef.current

    if (!input) {
      return
    }

    const currentHeight = input.getBoundingClientRect().height
    const isPromptShorter = prompt.length < promptLengthRef.current
    promptLengthRef.current = prompt.length

    let contentHeight = input.scrollHeight

    if (isPromptShorter) {
      input.style.height = 'auto'
      contentHeight = input.scrollHeight
      input.style.height = `${currentHeight}px`
    }

    const nextHeight = Math.min(contentHeight, 140)
    input.style.overflowY = contentHeight > 140 ? 'auto' : 'hidden'

    if (nextHeight === promptHeightRef.current) {
      return
    }

    promptHeightRef.current = nextHeight
    input.style.height = `${currentHeight}px`

    const animationFrame = requestAnimationFrame(() => {
      input.style.height = `${nextHeight}px`
    })

    return () => cancelAnimationFrame(animationFrame)
  }, [prompt])

  useLayoutEffect(() => {
    if (!confirmedCategory) {
      return
    }

    const messages = conversationMessagesRef.current
    messages?.scrollTo({
      top: messages.scrollHeight,
      left: 0,
      behavior: 'smooth',
    })
  }, [
    confirmedCategory,
    confirmedLocation,
    confirmedTargetCustomer,
    confirmedOperatingHours,
    followupTypewriter.isComplete,
    locationConfirmationTypewriter.isComplete,
    targetCustomerConfirmationTypewriter.isComplete,
    operatingHoursConfirmationTypewriter.isComplete,
    isSummaryConfirmed,
    analysisProgressStage,
  ])

  useEffect(() => {
    if (
      analysisProgressStage !== 'message' ||
      !analysisProgressTypewriter.isComplete
    ) {
      return
    }

    return scheduleAnalysisLoading()
  }, [analysisProgressStage, analysisProgressTypewriter.isComplete, scheduleAnalysisLoading])

  function resetConsulting() {
    cancelIntro()
    cancelAnalysisReport()
    clearAnalysisProgressMessageTimer()
    setIsRestoredSession(false)
    setPrompt('')
    setPendingPrompt(null)
    setSubmittedPrompt(null)
    setAssistantMessage(null)
    resetFlow()
    resetAnalysisReportState()
    setIsAttachmentMenuOpen(false)
    setIsPromptExpanded(false)
  }

  function restoreSession(session: ConsultationSession) {
    cancelIntro()
    cancelAnalysisReport()
    clearAnalysisProgressMessageTimer()
    setIsRestoredSession(true)
    setPrompt('')
    setPendingPrompt(session.pendingPrompt)
    setSubmittedPrompt(session.submittedPrompt)
    setAssistantMessage(session.assistantMessage)
    restoreFlow(session)
    resetAnalysisReportState()
    setIsAttachmentMenuOpen(false)
    setIsPromptExpanded(false)
  }

  function removeSessionReport(sessionId: string) {
    deleteReport(sessionId)
  }

  function handleConversationGutterWheel(
    event: ReactWheelEvent<HTMLElement>,
  ) {
    if (event.target !== event.currentTarget) {
      return
    }

    const messages = conversationMessagesRef.current

    if (!messages) {
      return
    }

    messages.scrollTop += event.deltaY
  }

  function handlePromptSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const trimmedPrompt = prompt.trim()

    if (!trimmedPrompt || isCollectingCategory || isTransitioningToConversation) {
      return
    }

    beginSession()
    setIsRestoredSession(false)
    setPendingPrompt(trimmedPrompt)
    setPrompt('')
    setIsAttachmentMenuOpen(false)
    setIsPromptExpanded(false)
  }

  function handleCategorySubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    confirmCategory()
  }

  function handleLocationConfirm(location: LocationSelection) {
    confirmLocation(location)
    clearAnalysisReportError()
  }

  function handleTargetCustomerConfirm(customer: TargetCustomerSelection) {
    confirmTargetCustomer(customer)
    clearAnalysisReportError()
  }

  function handleTargetCustomerChange() {
    editTargetCustomer()
    clearAnalysisReportError()
  }

  function handleSummaryCategoryChange(categoryLabel: string) {
    changeSummaryCategory(categoryLabel)
    clearAnalysisReportError()
  }

  function handleSummaryLocationChange(location: LocationSelection) {
    changeSummaryLocation(location)
    clearAnalysisReportError()
  }

  async function handleSummaryConfirm(privacyConsent: true) {
    if (
      !confirmedCategoryLabel ||
      !confirmedLocation ||
      !confirmedTargetCustomer ||
      !confirmedOperatingHours
    ) {
      return
    }

    await submitAnalysisReport(
      () => ({
        region:
          confirmedLocation.address ||
          confirmedLocation.roadAddress ||
          confirmedLocation.displayName,
        category: confirmedCategoryLabel,
        targetCustomerGroup: formatTargetCustomerGroup(
          confirmedTargetCustomer,
        ),
        operatingHours: `${confirmedOperatingHours.operatingDays ?? '평일'} ${confirmedOperatingHours.startTime}~${confirmedOperatingHours.endTime}`,
        email: user.email,
        privacyConsent,
      }),
      confirmSummary,
      clearSummaryConfirmation,
    )
  }

  function handleLogout() {
    cancelIntro()
    cancelAnalysisReport()
    void logout().catch(() => {
      navigate('/login?reason=logout-failed', { replace: true })
    })
  }

  function handleLocationAnalysisReportDownload() {
    downloadAnalysisReport()
  }

  function handleOperatingHoursConfirm(operatingHours: OperatingHours) {
    confirmOperatingHours(operatingHours)
    clearAnalysisReportError()
  }

  function handleOperatingHoursChange() {
    editOperatingHours()
    clearAnalysisReportError()
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault()
      event.currentTarget.form?.requestSubmit()
    }
  }

  function handlePromptChange(event: ChangeEvent<HTMLTextAreaElement>) {
    const input = event.currentTarget
    const nextPrompt = input.value

    setPrompt(nextPrompt)
    setIsPromptExpanded(
      nextPrompt.length > 0 && (isPromptExpanded || input.scrollHeight > 44),
    )
  }

  function handleStarterPromptSelect(starterPrompt: string) {
    if (isCollectingCategory || isTransitioningToConversation) {
      return
    }

    setPrompt(starterPrompt)
    setIsPromptExpanded(false)

    requestAnimationFrame(() => promptInputRef.current?.focus())
  }

  function renderComposer(
    isLocked: boolean,
    lockedPlaceholder?: string,
    isTransitioning = false,
  ) {
    return (
      <ConsultationComposer
        isLocked={isLocked}
        lockedPlaceholder={lockedPlaceholder}
        isTransitioning={isTransitioning}
        pendingPrompt={pendingPrompt}
        prompt={prompt}
        isPromptExpanded={isPromptExpanded}
        isAttachmentMenuOpen={isAttachmentMenuOpen}
        promptInputRef={promptInputRef}
        categorySequence={categorySequence}
        confirmedCategory={confirmedCategory}
        confirmedLocation={confirmedLocation}
        confirmedTargetCustomer={confirmedTargetCustomer}
        confirmedOperatingHours={confirmedOperatingHours}
        reportStatus={
          locationAnalysisReport ? 'ready'
            : isSubmittingAnalysisReport ? 'pending'
              : analysisReportSubmissionError ? 'failed'
                : isSummaryConfirmed ? 'submitted' : null
        }
        handlePromptSubmit={handlePromptSubmit}
        handlePromptChange={handlePromptChange}
        handleKeyDown={handleKeyDown}
        setIsAttachmentMenuOpen={setIsAttachmentMenuOpen}
      />
    )
  }

  return (
    <ConsultingLayout
      sidebar={(
        <ConsultationSidebar
          user={user}
          sessionCount={sessions.length}
          activeSessionId={activeSessionId}
          pinnedSessions={pinnedSessions}
          unpinnedSessions={unpinnedSessions}
          openSessionMenuId={openSessionMenuId}
          editingSessionId={editingSessionId}
          editingSessionTitle={editingSessionTitle}
          setEditingSessionTitle={setEditingSessionTitle}
          startNewConsultation={startNewConsultation}
          handleSessionSelect={handleSessionSelect}
          toggleSessionMenu={toggleSessionMenu}
          startSessionRename={startSessionRename}
          cancelSessionRename={cancelSessionRename}
          submitSessionRename={submitSessionRename}
          pinSession={pinSession}
          requestSessionDeletion={openSessionDeletion}
          handleLogout={handleLogout}
          newChatButtonRef={newChatButtonRef}
          isDeletionDialogOpen={sessionPendingDeletion !== null}
        />
      )}
      overlay={sessionPendingDeletion ? (
        <ConsultationDeleteDialog
          session={sessionPendingDeletion}
          deletionError={deletionError}
          onCancel={cancelSessionDeletion}
          onConfirm={handleSessionDeleteConfirm}
        />
      ) : null}
      feedback={(
        <ConsultationStorageFeedback
          readFailed={readFailed}
          writeFailed={writeFailed}
          reportStorageIssue={reportStorageIssue}
          reportDeletionFailed={reportDeletionFailed}
        />
      )}
      isDeletionDialogOpen={sessionPendingDeletion !== null}
      handleLogout={handleLogout}
      isCollectingCategory={isCollectingCategory}
      isTransitioningToConversation={isTransitioningToConversation}
      chatMainRef={chatMainRef}
      pendingPrompt={pendingPrompt}
      hasSubmittedPrompt={submittedPrompt !== null}
    >
      {submittedPrompt ? (
        <ConsultationConversation
          locationScope={activeSessionId}
          state={{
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
            hasAnalysisReport: locationAnalysisReport !== null,
            accountEmail: user.email,
          }}
          actions={{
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
          }}
          conversationMessagesRef={conversationMessagesRef}
          composer={renderComposer(
            true,
            !categorySequence.isComplete
              ? 'AI가 답변과 선택지를 작성하고 있어요'
              : !confirmedCategory
                ? '먼저 가게 카테고리를 선택해 주세요'
                : !followupTypewriter.isComplete
                  ? 'AI가 다음 질문을 작성하고 있어요'
                  : !confirmedLocation
                    ? '희망 장소를 선택해 주세요'
                    : !locationConfirmationTypewriter.isComplete
                      ? 'AI가 다음 질문을 작성하고 있어요'
                    : !confirmedTargetCustomer
                      ? '주요 고객층을 선택해 주세요'
                      : !targetCustomerConfirmationTypewriter.isComplete
                        ? 'AI가 다음 질문을 작성하고 있어요'
                      : !confirmedOperatingHours
                        ? '주요 운영 시간을 선택해 주세요'
                        : !operatingHoursConfirmationTypewriter.isComplete
                          ? 'AI가 다음 질문을 작성하고 있어요'
                          : '입력한 정보를 확인해 주세요',
          )}
        />
      ) : (
        <ConsultationStart
          isTransitioningToConversation={isTransitioningToConversation}
          handleStarterPromptSelect={handleStarterPromptSelect}
          composer={renderComposer(
            isTransitioningToConversation,
            '상담 대화로 이동하고 있어요',
            isTransitioningToConversation,
          )}
        />
      )}
    </ConsultingLayout>
  )
}

export default AiHomePage
