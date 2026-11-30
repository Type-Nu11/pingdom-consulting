import styled, { keyframes } from 'styled-components'
import { appColors } from '../../styles/theme'

const userMessageEnter = keyframes`
  from {
    opacity: 0;
    transform: translateY(14px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
`

const assistantMessageEnter = keyframes`
  from {
    opacity: 0;
    transform: translateX(-28px) translateY(16px);
  }
  to {
    opacity: 1;
    transform: translateX(0) translateY(0);
  }
`

const composerDockEnter = keyframes`
  0% {
    opacity: 0.45;
    transform: translateY(38px) scale(0.96);
  }
  70% {
    opacity: 1;
    transform: translateY(-5px) scale(1.01);
  }
  100% {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
`

const categoryPanelEnter = keyframes`
  0% {
    opacity: 0;
    transform: translateY(38px) scale(0.94);
  }
  70% {
    opacity: 1;
    transform: translateY(-5px) scale(1.012);
  }
  100% {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
`

const typingDotBounce = keyframes`
  0%,
  60%,
  100% {
    opacity: 0.35;
    transform: translateY(0) scale(0.85);
  }
  30% {
    opacity: 1;
    transform: translateY(-6px) scale(1.08);
  }
`

const cursorBlink = keyframes`
  0%,
  45% {
    opacity: 1;
  }
  46%,
  100% {
    opacity: 0;
  }
`

const selectedOptionPulse = keyframes`
  0% {
    transform: scale(1);
  }
  45% {
    transform: scale(1.018);
  }
  100% {
    transform: scale(1);
  }
`

const categoryOptionEnter = keyframes`
  from {
    opacity: 0;
    transform: translateY(18px) scale(0.96);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
`

const contextStreamPulse = keyframes`
  0%,
  100% {
    opacity: 0.18;
    transform: scale(0.985);
  }
  50% {
    opacity: 0.48;
    transform: scale(1.015);
  }
`

export const ConversationLayout = styled.section`
  position: relative;
  z-index: 1;
  width: 100%;
  height: 100%;
  min-height: 0;
  display: flex;
  flex: none;
  flex-direction: column;
  margin: 0 auto;
`

export const ConversationMessages = styled.div`
  min-height: 0;
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 24px;
  overflow-y: auto;
  padding: 40px max(8px, calc((100% - 800px) / 2 + 8px)) 28px;
  scrollbar-width: none;
  -ms-overflow-style: none;

  &::-webkit-scrollbar {
    display: none;
    width: 0;
    height: 0;
  }

  @media (max-width: 520px) {
    gap: 20px;
    padding: 24px 0 20px;
  }
`

export const UserMessageRow = styled.div`
  display: flex;
  justify-content: flex-end;
  padding-left: 56px;
  animation: ${userMessageEnter} 560ms cubic-bezier(0.16, 1, 0.3, 1) both;

  &[data-initial-prompt-row='true'] {
    animation: none;
  }

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`

export const UserMessageBubble = styled.div`
  max-width: min(560px, 100%);
  padding: 12px 16px;
  border-radius: 18px 18px 4px 18px;
  background: #f1f1f3;
  color: ${appColors.text};
  font-size: 14px;
  letter-spacing: -0.02em;
  line-height: 1.65;
  white-space: pre-wrap;
`

export const AssistantMessageRow = styled.div`
  display: grid;
  grid-template-columns: 34px minmax(0, 1fr);
  align-items: start;
  gap: 12px;
  animation: ${assistantMessageEnter} 520ms 180ms
    cubic-bezier(0.16, 1, 0.3, 1) both;

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`

export const AssistantAvatar = styled.div`
  width: 34px;
  height: 34px;
  overflow: hidden;
  border-radius: 10px;
  background: ${appColors.primary};

  img {
    width: 100%;
    height: 100%;
    display: block;
    object-fit: cover;
  }
`

export const AssistantMessageContent = styled.div`
  position: relative;
  isolation: isolate;
  min-width: 0;

  &[data-streaming='true']::before {
    content: '';
    position: absolute;
    inset: -12px;
    z-index: -1;
    border-radius: 28px;
    background: radial-gradient(
      ellipse at 42% 28%,
      #ff19561a,
      transparent 68%
    );
    filter: blur(18px);
    pointer-events: none;
    animation: ${contextStreamPulse} 1.15s steps(8, end) infinite;
  }

  @media (prefers-reduced-motion: reduce) {
    &[data-streaming='true']::before {
      animation: none;
    }
  }
`

export const AssistantIntro = styled.p`
  min-height: 24px;
  max-width: 650px;
  margin: 5px 0 16px;
  color: ${appColors.text};
  font-size: 14px;
  letter-spacing: -0.02em;
  line-height: 1.7;
`

export const TypingIndicator = styled.span`
  min-height: 22px;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 2px 0;

  span {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: ${appColors.primary};
    animation: ${typingDotBounce} 900ms ease-in-out infinite;
  }

  span:nth-child(2) {
    animation-delay: 130ms;
  }

  span:nth-child(3) {
    animation-delay: 260ms;
  }

  @media (prefers-reduced-motion: reduce) {
    span {
      animation: none;
    }
  }
`

export const TypingCursor = styled.span`
  width: 2px;
  height: 1.1em;
  display: inline-block;
  margin-left: 2px;
  border-radius: 2px;
  background: ${appColors.primary};
  vertical-align: -0.15em;
  animation: ${cursorBlink} 720ms step-end infinite;

  @media (prefers-reduced-motion: reduce) {
    display: none;
  }
`

export const AssistantFollowup = styled.p`
  margin: 5px 0 0;
  color: ${appColors.text};
  font-size: 14px;
  letter-spacing: -0.02em;
  line-height: 1.7;
`

export const AnalysisReportDownloadButton = styled.button`
  display: inline-flex;
  align-items: center;
  gap: 9px;
  min-height: 46px;
  margin-top: 12px;
  padding: 0 18px;
  border: 1px solid transparent;
  border-radius: 14px;
  background: ${appColors.primary};
  box-shadow: 0 8px 20px #ff195633;
  color: ${appColors.primaryText};
  font-size: 14px;
  font-weight: 700;
  letter-spacing: -0.02em;
  cursor: pointer;
  transition:
    transform 150ms ease,
    box-shadow 150ms ease,
    filter 150ms ease;

  svg {
    width: 18px;
    height: 18px;
    fill: none;
    stroke: currentColor;
    stroke-linecap: round;
    stroke-linejoin: round;
    stroke-width: 2;
  }

  &:hover {
    transform: translateY(-1px);
    box-shadow: 0 12px 24px #ff19563d;
    filter: brightness(1.02);
  }

  &:active {
    transform: translateY(0);
    box-shadow: 0 5px 12px #ff19562e;
  }

  &:focus-visible {
    outline: 2px solid ${appColors.primarySoft};
    outline-offset: 3px;
  }
`

export const ConversationComposer = styled.div`
  width: min(800px, 100%);
  flex-shrink: 0;
  margin: 0 auto;
  padding: 12px 8px 0;
  background: linear-gradient(transparent, ${appColors.background} 18%);
  animation: ${composerDockEnter} 760ms cubic-bezier(0.16, 1, 0.3, 1) both;

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }

  @media (max-width: 520px) {
    padding-right: 0;
    padding-left: 0;
  }
`

export const ConversationEnd = styled.div`
  width: 1px;
  height: 1px;
  flex-shrink: 0;
`

export const CategoryPanel = styled.div`
  position: relative;
  width: 100%;
  overflow: hidden;
  border: 0;
  border-radius: 20px;
  background: ${appColors.surface};
  box-shadow: 0 12px 34px #0000000a;
  text-align: left;

  &[data-animated='true'] {
    animation: ${categoryPanelEnter} 620ms steps(10, end) both;
  }

  @media (prefers-reduced-motion: reduce) {
    &[data-animated='true'] {
      animation: none;
    }
  }
`

export const CategoryPanelHeader = styled.div`
  min-height: 68px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 14px 22px;
  border-bottom: 1px solid ${appColors.borderSoft};
`

export const CategoryPanelTitle = styled.div`
  display: flex;
  align-items: center;
  gap: 10px;
  color: ${appColors.strongText};
  font-size: 15px;
  font-weight: 600;

  > span:first-child {
    min-width: 1px;
  }

  img {
    width: 30px;
    height: 30px;
    display: block;
    border-radius: 8px;
  }
`

export const StepBadge = styled.span`
  min-width: 46px;
  min-height: 26px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 2px;
  flex-shrink: 0;
  padding: 5px 9px;
  border-radius: 999px;
  background: ${appColors.surfaceLow};
  color: ${appColors.muted};
  font-size: 12px;
  font-weight: 500;
`

export const CategoryForm = styled.form`
  padding: 24px;

  @media (max-width: 520px) {
    padding: 20px 16px;
  }
`

export const CategoryFieldset = styled.fieldset`
  min-width: 0;
  margin: 0;
  padding: 0;
  border: 0;
`

export const CategoryQuestion = styled.legend`
  width: 100%;
  min-height: 30px;
  padding: 0;
  color: ${appColors.strongText};
  font-size: clamp(18px, 2vw, 21px);
  font-weight: 500;
  letter-spacing: -0.04em;
  line-height: 1.4;
`

export const CategoryHelp = styled.p`
  min-height: 22px;
  margin: 8px 0 0;
  color: ${appColors.muted};
  font-size: 14px;
  letter-spacing: -0.02em;
  line-height: 1.6;
`

export const CategoryList = styled.div`
  display: grid;
  gap: 8px;
  margin-top: 22px;
`

export const CustomCategoryField = styled.div`
  display: grid;
  gap: 8px;
  margin-top: 12px;
  animation: ${categoryOptionEnter} 280ms cubic-bezier(0.16, 1, 0.3, 1) both;

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`

export const CustomCategoryLabel = styled.label`
  color: ${appColors.muted};
  font-size: 13px;
  font-weight: 500;
  letter-spacing: -0.02em;
`

export const CustomCategoryInput = styled.input`
  width: 100%;
  min-height: 48px;
  padding: 0 14px;
  border: 1px solid ${appColors.border};
  border-radius: 12px;
  background: ${appColors.surface};
  color: ${appColors.text};
  font: inherit;
  font-size: 14px;
  outline: none;
  transition:
    border-color 150ms ease,
    box-shadow 150ms ease;

  &::placeholder {
    color: #a8a8af;
  }

  &:focus {
    border-color: ${appColors.primary};
    box-shadow: 0 0 0 3px #ff195614;
  }
`

export const CategoryOption = styled.button`
  width: 100%;
  min-height: 50px;
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 14px;
  border: 1px solid ${appColors.border};
  border-radius: 12px;
  background: ${appColors.surface};
  color: ${appColors.text};
  font-size: 14px;
  font-weight: 500;
  text-align: left;
  transition:
    border-color 150ms ease,
    background 150ms ease,
    transform 150ms ease;
  animation: ${categoryOptionEnter} 360ms cubic-bezier(0.16, 1, 0.3, 1)
    both;

  &:hover {
    border-color: ${appColors.primarySoft};
    background: ${appColors.primaryTint};
  }

  &[data-selected='true'] {
    border-color: ${appColors.primary};
    background: #ff19560d;
    animation: ${selectedOptionPulse} 360ms cubic-bezier(0.16, 1, 0.3, 1);
  }

  &:active {
    transform: scale(0.995);
  }

  &:focus-visible {
    outline: 2px solid ${appColors.primarySoft};
    outline-offset: 2px;
  }

  fieldset:disabled & {
    opacity: 0.55;
    cursor: default;
  }

  fieldset:disabled &[data-selected='true'] {
    opacity: 1;
  }

  @media (prefers-reduced-motion: reduce) {
    animation: none;

    &[data-selected='true'] {
      animation: none;
    }
  }
`

export const CategoryTypingText = styled.span`
  min-width: 0;
  display: inline-flex;
  align-items: center;
  gap: 2px;
`

export const SelectionIndicator = styled.span`
  width: 22px;
  height: 22px;
  flex-shrink: 0;
  display: grid;
  place-items: center;
  border: 1px solid ${appColors.border};
  border-radius: 50%;
  color: ${appColors.primaryText};
  font-size: 13px;
  line-height: 1;

  button[data-selected='true'] & {
    border-color: ${appColors.primary};
    background: ${appColors.primary};
  }
`

export const CategoryConfirmButton = styled.button`
  width: 100%;
  min-height: 52px;
  margin-top: 22px;
  padding: 0 18px;
  border: 0;
  border-radius: 14px;
  background: ${appColors.primary};
  color: ${appColors.primaryText};
  font-size: 14px;
  font-weight: 600;
  transition:
    background 150ms ease,
    transform 150ms ease;

  &:hover:not(:disabled) {
    background: ${appColors.primaryHover};
  }

  &:active:not(:disabled) {
    transform: scale(0.995);
  }

  &:disabled {
    background: #eeeeef;
    color: #b7b7bd;
    cursor: default;
  }

  &:focus-visible {
    outline: 2px solid ${appColors.primarySoft};
    outline-offset: 2px;
  }
`

export const CategorySelectionStatus = styled.p`
  margin: 12px 0 0;
  color: ${appColors.muted};
  font-size: 13px;
  text-align: center;

  strong {
    color: ${appColors.primary};
    font-weight: 600;
  }
`
