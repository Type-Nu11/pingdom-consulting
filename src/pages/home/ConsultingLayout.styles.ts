import styled, { keyframes } from 'styled-components'
import { appColors } from '../../styles/theme'

const cloudDrift = keyframes`
  0%,
  100% {
    transform: translate(-51%, -51%) rotate(-5deg) scale(1);
    border-radius: 44% 56% 39% 61% / 58% 43% 57% 42%;
  }

  35% {
    transform: translate(-45%, -56%) rotate(3deg) scale(1.08, 0.93);
    border-radius: 52% 48% 57% 43% / 46% 58% 42% 54%;
  }

  70% {
    transform: translate(-57%, -46%) rotate(-12deg) scale(0.92, 1.1);
    border-radius: 39% 61% 46% 54% / 61% 39% 56% 44%;
  }
`

const floatingPromptToUserMessage = keyframes`
  from {
    top: var(--prompt-start-top);
    right: var(--prompt-start-right);
    border-radius: 30px;
    background: ${appColors.surface};
    box-shadow: 0 8px 28px #00000012;
  }
  to {
    top: var(--prompt-end-top);
    right: var(--prompt-end-right);
    border-radius: 18px 18px 4px 18px;
    background: #f1f1f3;
    box-shadow: none;
  }
`

export const PageShell = styled.div`
  height: 100dvh;
  min-height: 560px;
  display: grid;
  grid-template-columns: 256px minmax(0, 1fr);
  overflow: hidden;
  background: ${appColors.background};

  @media (max-width: 768px) {
    display: block;
  }
`

export const Workspace = styled.div`
  height: 100%;
  min-width: 0;
  min-height: 0;
  display: flex;
  flex-direction: column;
`

export const TopBar = styled.header`
  min-height: 64px;
  display: none;
  align-items: center;
  justify-content: space-between;
  padding: 0 24px;

  @media (max-width: 768px) {
    min-height: 58px;
    display: flex;
    gap: 12px;
    padding: 0 18px;
    border-bottom: 1px solid ${appColors.borderSoft};
  }
`

export const MobileBrandLogo = styled.img`
  width: 168px;
  height: auto;
  display: none;

  @media (max-width: 768px) {
    display: block;
  }
`

export const ChatMain = styled.main`
  position: relative;
  isolation: isolate;
  min-width: 0;
  min-height: 0;
  flex: 1;
  display: flex;
  overflow-x: hidden;
  overflow-y: auto;
  padding: 0 32px 64px;

  &[data-conversation='true'] {
    overflow: clip;
    padding-bottom: 24px;
  }

  &[data-transitioning='true'] {
    overflow: clip;
  }

  &::before {
    content: '';
    position: absolute;
    top: 50%;
    left: 50%;
    z-index: 0;
    width: min(1040px, 96%);
    height: min(600px, 82%);
    transform: translate(-51%, -51%) rotate(-5deg);
    border-radius: 44% 56% 39% 61% / 58% 43% 57% 42%;
    background:
      radial-gradient(
        ellipse 62% 50% at 34% 46%,
        #ff19561a 0%,
        #ff19560c 48%,
        transparent 74%
      ),
      radial-gradient(
        ellipse 48% 66% at 69% 54%,
        #ff195618 0%,
        #ff19560a 52%,
        transparent 76%
      ),
      radial-gradient(
        ellipse 40% 34% at 57% 24%,
        #ff195610 0%,
        transparent 72%
    );
    filter: blur(36px);
    pointer-events: none;
    will-change: transform, border-radius;
    animation: ${cloudDrift} 8s ease-in-out infinite;
    opacity: 1;
    transition:
      opacity 700ms ease,
      filter 700ms ease;

    @media (prefers-reduced-motion: reduce) {
      animation: none;
    }
  }

  &[data-conversation='true']::before {
    opacity: 0.48;
    filter: blur(52px);
  }

  &[data-transitioning='true']::before {
    opacity: 0.68;
    filter: blur(46px);
  }

  @media (max-width: 768px) {
    padding: 0 18px 32px;

    &::before {
      width: 130%;
      height: min(460px, 68%);
      opacity: 0.72;
    }
  }
`

export const FloatingPromptBubble = styled.div`
  --prompt-start-top: calc(50% + 24px);
  --prompt-start-right: max(0px, calc((100% - 760px) / 2));
  --prompt-end-top: 40px;
  --prompt-end-right: max(8px, calc((100% - 800px) / 2 + 8px));

  position: absolute;
  z-index: 5;
  top: var(--prompt-start-top);
  right: var(--prompt-start-right);
  width: fit-content;
  max-width: min(560px, calc(100% - 64px));
  min-height: 48px;
  display: flex;
  align-items: center;
  padding: 12px 16px;
  border-radius: 30px;
  background: ${appColors.surface};
  box-shadow: 0 8px 28px #00000012;
  color: ${appColors.text};
  font-size: 14px;
  letter-spacing: -0.02em;
  line-height: 1.65;
  text-align: left;
  white-space: pre-wrap;
  pointer-events: none;
  opacity: 1;
  will-change: top, right, border-radius, background, box-shadow, opacity;
  animation: ${floatingPromptToUserMessage} 480ms
    cubic-bezier(0.22, 1, 0.36, 1) both;
  transition: opacity 220ms ease;

  &[data-handoff='true'] {
    opacity: 0;
  }

  @media (max-width: 520px) {
    --prompt-start-top: calc(50% + 16px);
    --prompt-start-right: 18px;
    --prompt-end-top: 24px;
    --prompt-end-right: 18px;

    max-width: calc(100% - 36px);
  }

  @media (prefers-reduced-motion: reduce) {
    animation: none;
    top: var(--prompt-end-top);
    right: var(--prompt-end-right);
  }
`
