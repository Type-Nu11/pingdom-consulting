import { useRef, type RefObject } from 'react'
import type { ConsultationSession } from '../../features/consultation/model/consultation.types'
import { formatSessionPreview } from '../../features/consultation/model/consultationHistory'
import { LogoutButton } from './ConsultationControls.styles'
import { PlusIcon } from './PlusIcon'
import * as S from './ConsultationSidebar.styles'

type ConsultationSidebarProps = {
  user: { username: string; email: string }
  sessionCount: number
  activeSessionId: string | null
  pinnedSessions: ConsultationSession[]
  unpinnedSessions: ConsultationSession[]
  openSessionMenuId: string | null
  editingSessionId: string | null
  editingSessionTitle: string
  setEditingSessionTitle: (title: string) => void
  startNewConsultation: () => void
  handleSessionSelect: (session: ConsultationSession) => void
  toggleSessionMenu: (sessionId: string) => void
  startSessionRename: (session: ConsultationSession) => void
  cancelSessionRename: () => void
  submitSessionRename: () => void
  pinSession: (sessionId: string) => void
  requestSessionDeletion: (sessionId: string, trigger: HTMLButtonElement | null) => void
  handleLogout: () => void
  newChatButtonRef: RefObject<HTMLButtonElement | null>
  isDeletionDialogOpen: boolean
}

export function ConsultationSidebar({
  user,
  sessionCount,
  activeSessionId,
  pinnedSessions,
  unpinnedSessions,
  openSessionMenuId,
  editingSessionId,
  editingSessionTitle,
  setEditingSessionTitle,
  startNewConsultation,
  handleSessionSelect,
  toggleSessionMenu,
  startSessionRename,
  cancelSessionRename,
  submitSessionRename,
  pinSession,
  requestSessionDeletion,
  handleLogout,
  newChatButtonRef,
  isDeletionDialogOpen,
}: ConsultationSidebarProps) {
  const openMenuTriggerRef = useRef<HTMLButtonElement>(null)

  function renderSessionItems(sessionItems: ConsultationSession[]) {
    return sessionItems.map((session) => (
      <S.HistoryItem key={session.id} data-active={session.id === activeSessionId}>
        {editingSessionId === session.id ? (
          <S.HistoryRenameForm onSubmit={(event) => { event.preventDefault(); submitSessionRename() }}>
            <S.HistoryRenameInput
              value={editingSessionTitle}
              onChange={(event) =>
                setEditingSessionTitle(event.currentTarget.value)
              }
              onKeyDown={(event) => {
                if (event.key === 'Escape') {
                  cancelSessionRename()
                }
              }}
              maxLength={60}
              autoFocus
              aria-label="세션 이름 변경"
            />
          </S.HistoryRenameForm>
        ) : (
          <S.HistorySelectButton
            type="button"
            aria-current={session.id === activeSessionId ? 'page' : undefined}
            onClick={() => handleSessionSelect(session)}
          >
            <S.HistoryTitle>{formatSessionPreview(session.title)}</S.HistoryTitle>
          </S.HistorySelectButton>
        )}

        {editingSessionId !== session.id ? (
          <S.HistoryActions>
            <S.HistoryMenuToggle
              type="button"
              aria-label={`${session.title} 메뉴`}
              aria-haspopup="menu"
              aria-expanded={openSessionMenuId === session.id}
              ref={openSessionMenuId === session.id ? openMenuTriggerRef : undefined}
              onClick={(event) => { event.stopPropagation(); toggleSessionMenu(session.id) }}
            >
              ⋮
            </S.HistoryMenuToggle>

            {openSessionMenuId === session.id ? (
              <S.HistoryMenu role="menu">
                <S.HistoryMenuItem
                  type="button"
                  role="menuitem"
                  onClick={(event) => { event.stopPropagation(); startSessionRename(session) }}
                >
                  이름 변경
                </S.HistoryMenuItem>
                <S.HistoryMenuItem
                  type="button"
                  role="menuitem"
                  onClick={(event) => { event.stopPropagation(); pinSession(session.id) }}
                >
                  {session.isPinned ? '고정 해제' : '고정하기'}
                </S.HistoryMenuItem>
                <S.HistoryMenuItem
                  type="button"
                  role="menuitem"
                  data-danger="true"
                  onClick={(event) => { event.stopPropagation(); requestSessionDeletion(session.id, openMenuTriggerRef.current) }}
                >
                  삭제
                </S.HistoryMenuItem>
              </S.HistoryMenu>
            ) : null}
          </S.HistoryActions>
        ) : null}
      </S.HistoryItem>
    ))
  }

  return (
    <S.Sidebar inert={isDeletionDialogOpen}>
      <S.SidebarHeader>
        <S.BrandLogo src="/pingdom-logo.png" alt="Pingdom" />
      </S.SidebarHeader>

      <S.NewChatButton type="button" onClick={startNewConsultation} ref={newChatButtonRef}>
        <PlusIcon />
        새 상담
      </S.NewChatButton>

      {pinnedSessions.length > 0 ? (
        <S.PinnedSection>
          <S.PinnedLabel>고정됨</S.PinnedLabel>
          <S.HistoryList aria-label="고정된 채팅 목록">
            {renderSessionItems(pinnedSessions)}
          </S.HistoryList>
        </S.PinnedSection>
      ) : null}

      <S.SidebarContent>
        <S.SidebarLabel>채팅</S.SidebarLabel>
        {sessionCount === 0 ? (
          <S.EmptyHistory>아직 저장된 채팅이 없습니다.</S.EmptyHistory>
        ) : unpinnedSessions.length > 0 ? (
          <S.HistoryList aria-label="저장된 상담 목록">
            {renderSessionItems(unpinnedSessions)}
          </S.HistoryList>
        ) : null}
      </S.SidebarContent>
      <S.AccountPanel>
        <S.AccountInfo>
          <strong>{user.username}</strong>
          <span>{user.email}</span>
        </S.AccountInfo>
        <LogoutButton type="button" onClick={handleLogout}>
          로그아웃
        </LogoutButton>
      </S.AccountPanel>
    </S.Sidebar>
  )
}
