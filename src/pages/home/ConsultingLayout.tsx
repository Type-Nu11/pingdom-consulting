import type { ReactNode, RefObject } from 'react'
import { LogoutButton } from './ConsultationControls.styles'
import * as S from './ConsultingLayout.styles'

type ConsultingLayoutProps = {
  sidebar: ReactNode
  overlay: ReactNode
  feedback: ReactNode
  children: ReactNode
  isDeletionDialogOpen: boolean
  handleLogout: () => void
  isCollectingCategory: boolean
  isTransitioningToConversation: boolean
  chatMainRef: RefObject<HTMLElement | null>
  pendingPrompt: string | null
  hasSubmittedPrompt: boolean
}

export function ConsultingLayout({
  sidebar,
  overlay,
  feedback,
  children,
  isDeletionDialogOpen,
  handleLogout,
  isCollectingCategory,
  isTransitioningToConversation,
  chatMainRef,
  pendingPrompt,
  hasSubmittedPrompt,
}: ConsultingLayoutProps) {
  return (
    <S.PageShell>
      {sidebar}

      <S.Workspace inert={isDeletionDialogOpen}>
        <S.TopBar>
          <S.MobileBrandLogo src="/pingdom-logo.png" alt="Pingdom" />
          <LogoutButton type="button" onClick={handleLogout}>
            로그아웃
          </LogoutButton>
        </S.TopBar>

        {feedback}
        <S.ChatMain
          data-conversation={isCollectingCategory}
          data-transitioning={isTransitioningToConversation}
          ref={chatMainRef}
          tabIndex={-1}
        >
          {pendingPrompt ? (
            <S.FloatingPromptBubble
              data-handoff={hasSubmittedPrompt}
              aria-hidden={hasSubmittedPrompt}
            >
              {pendingPrompt}
            </S.FloatingPromptBubble>
          ) : null}
          {children}
        </S.ChatMain>
      </S.Workspace>

      {overlay}
    </S.PageShell>
  )
}
