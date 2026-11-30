import type { ReactNode } from 'react'
import * as S from './ConsultationStart.styles'

const STARTER_PROMPTS = [
  '수원역 근처에 브런치 카페를 열고 싶어요.',
  '직장인이 많이 찾는 점심 식당 입지를 추천해 주세요.',
  '20대가 많이 찾는 팝업스토어 위치를 찾고 싶어요.',
] as const

function StarterPromptIcon({ index }: { index: number }) {
  if (index === 0) {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M12 21s6-5.1 6-11a6 6 0 1 0-12 0c0 5.9 6 11 6 11Z" />
        <circle cx="12" cy="10" r="2" />
      </svg>
    )
  }

  if (index === 1) {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M4 10h16v9H4zM3 10l2-5h14l2 5M8 14h3" />
      </svg>
    )
  }

  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="8" />
      <circle cx="12" cy="12" r="3" />
      <path d="M12 2v3M12 19v3M2 12h3M19 12h3" />
    </svg>
  )
}

type ConsultationStartProps = {
  isTransitioningToConversation: boolean
  composer: ReactNode
  handleStarterPromptSelect: (prompt: string) => void
}

export function ConsultationStart({ isTransitioningToConversation, composer, handleStarterPromptSelect }: ConsultationStartProps) {
  return (
    <S.EmptyState
      aria-live="polite"
      data-leaving={isTransitioningToConversation}
    >
      <S.MessageTitle>어떤 가게를 준비하고 계신가요?</S.MessageTitle>
      <S.MessageText>
        준비하고 있는 가게를 편하게 말씀해 주세요. 필요한 조건은
        대화를 통해 하나씩 여쭤볼게요.
      </S.MessageText>
      {composer}
      <S.StarterPromptSection aria-label="상담 시작 추천 질문">
        <S.StarterPromptList>
          {STARTER_PROMPTS.map((starterPrompt) => (
            <S.StarterPromptButton
              key={starterPrompt}
              type="button"
              onClick={() => handleStarterPromptSelect(starterPrompt)}
            >
              <S.StarterPromptIcon>
                <StarterPromptIcon index={STARTER_PROMPTS.indexOf(starterPrompt)} />
              </S.StarterPromptIcon>
              <span>{starterPrompt}</span>
            </S.StarterPromptButton>
          ))}
        </S.StarterPromptList>
      </S.StarterPromptSection>
    </S.EmptyState>
  )
}
